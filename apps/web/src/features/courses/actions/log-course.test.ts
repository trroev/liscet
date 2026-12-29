import { beforeEach, describe, expect, it, vi } from "vitest"

const viewer = vi.fn()
const uploadCertificateBlob = vi.fn()
const deleteCertificateBlob = vi.fn()
const saveCourse = vi.fn()

vi.mock("server-only", () => ({}))

vi.mock("~/lib/queries/current-viewer", () => ({ viewer }))

vi.mock("../lib/certificate-blob", () => ({
  deleteCertificateBlob,
  uploadCertificateBlob,
}))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({ logCourse: saveCourse }))

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }))

const { logCourse } = await import("./log-course")

const makeFile = ({
  bytes,
  name,
  type,
}: Readonly<{
  bytes: number
  name: string
  type: string
}>): File => {
  const file = new File(["x"], name, { type })
  Object.defineProperty(file, "size", { value: bytes })
  return file
}

const stubViewer = (id = "user-1"): void => {
  viewer.mockResolvedValueOnce({ session: { id }, user: { id } })
}

const validFormData = (): FormData => {
  const formData = new FormData()
  formData.set("title", "Ethics 101")
  formData.set("provider", "State Board")
  formData.set("approvingBody", "NBCC")
  formData.set("completedAt", "2024-01-15")
  formData.set("hours", "2")
  formData.set("format", "live")
  formData.append("subjectCategories", "ethics")
  formData.append("subjectCategories", "general")
  return formData
}

describe("logCourse", () => {
  beforeEach(() => {
    viewer.mockReset()
    uploadCertificateBlob.mockReset()
    uploadCertificateBlob.mockResolvedValue({ pathname: "media/cert-abc.pdf" })
    deleteCertificateBlob.mockReset()
    saveCourse.mockReset()
    saveCourse.mockResolvedValue({ id: "course-1" })
  })

  it("rejects unauthenticated requests", async () => {
    viewer.mockResolvedValueOnce(null)
    const result = await logCourse(validFormData())
    expect(result).toEqual({
      code: "UNAUTHENTICATED",
      status: "error",
      message: "You must be signed in.",
    })
    expect(saveCourse).not.toHaveBeenCalled()
  })

  it("rejects a subject category the rules engine does not know", async () => {
    stubViewer()
    const formData = validFormData()
    formData.append("subjectCategories", "basket-weaving")

    const result = await logCourse(formData)

    expect(result).toEqual({
      status: "error",
      message: "Choose subject categories from the list.",
    })
    expect(saveCourse).not.toHaveBeenCalled()
  })

  it("rejects an Approving Body the rules engine does not know", async () => {
    stubViewer()
    const formData = validFormData()
    formData.set("approvingBody", "NASW")

    const result = await logCourse(formData)

    expect(result).toEqual({
      status: "error",
      message: "Choose an approving body from the list.",
    })
    expect(saveCourse).not.toHaveBeenCalled()
  })

  it("logs a course for the viewer", async () => {
    stubViewer("practitioner-9")
    const result = await logCourse(validFormData())

    expect(saveCourse).toHaveBeenCalledWith(
      expect.objectContaining({
        certificate: undefined,
        course: {
          approvingBody: "NBCC",
          completedAt: new Date("2024-01-15T00:00:00.000Z"),
          format: "live",
          hours: 2,
          provider: "State Board",
          subjectCategories: ["ethics", "general"],
          title: "Ethics 101",
        },
        practitionerId: "practitioner-9",
      })
    )
    expect(uploadCertificateBlob).not.toHaveBeenCalled()
    expect(result).toEqual({
      status: "success",
      data: { courseId: "course-1" },
    })
  })

  it("privately uploads and links a certificate", async () => {
    stubViewer()
    const formData = validFormData()
    formData.set(
      "certificate",
      makeFile({ name: "cert.pdf", type: "application/pdf", bytes: 2048 })
    )

    await logCourse(formData)

    expect(uploadCertificateBlob).toHaveBeenCalledWith({
      buffer: expect.any(Buffer),
      contentType: "application/pdf",
    })
    expect(saveCourse).toHaveBeenCalledWith(
      expect.objectContaining({
        certificate: { blobPathname: "media/cert-abc.pdf" },
      })
    )
  })

  it("reports an error and deletes the uploaded certificate when the write fails", async () => {
    stubViewer()
    saveCourse.mockRejectedValueOnce(new Error("evaluation failed"))
    const formData = validFormData()
    formData.set(
      "certificate",
      makeFile({ name: "cert.pdf", type: "application/pdf", bytes: 2048 })
    )

    const result = await logCourse(formData)

    expect(result).toMatchObject({ code: "INTERNAL_ERROR", status: "error" })
    expect(deleteCertificateBlob).toHaveBeenCalledWith({
      pathname: "media/cert-abc.pdf",
    })
  })

  it("rejects a disallowed certificate mime type without creating a course", async () => {
    stubViewer()
    const formData = validFormData()
    formData.set(
      "certificate",
      makeFile({ name: "cert.gif", type: "image/gif", bytes: 2048 })
    )

    const result = await logCourse(formData)

    expect(result.status).toBe("error")
    expect(uploadCertificateBlob).not.toHaveBeenCalled()
    expect(saveCourse).not.toHaveBeenCalled()
  })

  it("rejects an oversize certificate without creating a course", async () => {
    stubViewer()
    const formData = validFormData()
    formData.set(
      "certificate",
      makeFile({
        name: "cert.pdf",
        type: "application/pdf",
        bytes: 11 * 1024 * 1024,
      })
    )

    const result = await logCourse(formData)

    expect(result).toEqual({
      status: "error",
      message: "Certificate must be under 10 MB.",
    })
    expect(saveCourse).not.toHaveBeenCalled()
  })

  it("rejects invalid scalar input without creating a course", async () => {
    stubViewer()
    const formData = validFormData()
    formData.set("title", "")

    const result = await logCourse(formData)

    expect(result.status).toBe("error")
    expect(saveCourse).not.toHaveBeenCalled()
  })
})
