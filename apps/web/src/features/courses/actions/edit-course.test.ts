import { beforeEach, describe, expect, it, vi } from "vitest"

const viewer = vi.fn()
const uploadCertificateBlob = vi.fn()
const deleteCertificateBlob = vi.fn()
const updateCourse = vi.fn()
const captureException = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("~/lib/queries/current-viewer", () => ({ viewer }))
vi.mock("../lib/certificate-blob", () => ({
  deleteCertificateBlob,
  uploadCertificateBlob,
}))
vi.mock("@repo/db/client", () => ({ db: {} }))
vi.mock("@repo/db/practitioner", () => ({ updateCourse }))
vi.mock("@repo/logger/observability", () => ({
  captureException,
  scopeSentry: vi.fn(),
}))
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }))

const { editCourse } = await import("./edit-course")

const COURSE_ID = "2b8f0e5c-6f1e-4d5a-9a3c-1c2d3e4f5a6b"

const stubViewer = (id = "user-1"): void => {
  viewer.mockResolvedValueOnce({ session: { id }, user: { id } })
}

const pdf = (): File => {
  const file = new File(["x"], "cert.pdf", { type: "application/pdf" })
  Object.defineProperty(file, "size", { value: 2048 })
  return file
}

const validFormData = (): FormData => {
  const formData = new FormData()
  formData.set("courseId", COURSE_ID)
  formData.set("title", "Ethics 102")
  formData.set("completedAt", "2024-02-01")
  formData.set("hours", "5")
  formData.set("format", "in-person")
  formData.append("subjectCategories", "ethics")
  return formData
}

describe("editCourse", () => {
  beforeEach(() => {
    viewer.mockReset()
    uploadCertificateBlob.mockReset()
    uploadCertificateBlob.mockResolvedValue({
      pathname: "certificates/new.pdf",
    })
    deleteCertificateBlob.mockReset()
    captureException.mockReset()
    updateCourse.mockReset()
    updateCourse.mockResolvedValue({
      staleCertificateBlobPathname: null,
      status: "ok",
    })
  })

  it("rejects unauthenticated requests", async () => {
    viewer.mockResolvedValueOnce(null)

    const result = await editCourse(validFormData())

    expect(result).toMatchObject({ code: "UNAUTHENTICATED", status: "error" })
    expect(updateCourse).not.toHaveBeenCalled()
  })

  it("saves the edited fields for the viewer and keeps the certificate", async () => {
    stubViewer("practitioner-9")

    const result = await editCourse(validFormData())

    expect(updateCourse).toHaveBeenCalledWith(
      expect.objectContaining({
        certificate: { action: "keep" },
        course: {
          approvingBody: null,
          completedAt: new Date("2024-02-01T00:00:00.000Z"),
          format: "in-person",
          hours: 5,
          provider: null,
          subjectCategories: ["ethics"],
          title: "Ethics 102",
        },
        courseId: COURSE_ID,
        practitionerId: "practitioner-9",
      }),
    )
    expect(uploadCertificateBlob).not.toHaveBeenCalled()
    expect(deleteCertificateBlob).not.toHaveBeenCalled()
    expect(result).toEqual({ data: { courseId: COURSE_ID }, status: "success" })
  })

  it("uploads a replacement certificate, then deletes the old blob", async () => {
    stubViewer()
    updateCourse.mockResolvedValueOnce({
      staleCertificateBlobPathname: "certificates/old.pdf",
      status: "ok",
    })
    const formData = validFormData()
    formData.set("certificate", pdf())

    await editCourse(formData)

    expect(updateCourse).toHaveBeenCalledWith(
      expect.objectContaining({
        certificate: {
          action: "replace",
          blobPathname: "certificates/new.pdf",
        },
      }),
    )
    expect(deleteCertificateBlob).toHaveBeenCalledExactlyOnceWith({
      pathname: "certificates/old.pdf",
    })
  })

  it("removes the certificate, then deletes its blob", async () => {
    stubViewer()
    updateCourse.mockResolvedValueOnce({
      staleCertificateBlobPathname: "certificates/old.pdf",
      status: "ok",
    })
    const formData = validFormData()
    formData.set("removeCertificate", "true")

    await editCourse(formData)

    expect(updateCourse).toHaveBeenCalledWith(
      expect.objectContaining({ certificate: { action: "remove" } }),
    )
    expect(deleteCertificateBlob).toHaveBeenCalledExactlyOnceWith({
      pathname: "certificates/old.pdf",
    })
  })

  it("still reports success when the old blob delete fails", async () => {
    stubViewer()
    const blobError = new Error("blob store down")
    deleteCertificateBlob.mockRejectedValueOnce(blobError)
    updateCourse.mockResolvedValueOnce({
      staleCertificateBlobPathname: "certificates/old.pdf",
      status: "ok",
    })
    const formData = validFormData()
    formData.set("removeCertificate", "true")

    const result = await editCourse(formData)

    expect(result.status).toBe("success")
    expect(captureException).toHaveBeenCalledWith(blobError)
  })

  it("refuses a Course the viewer does not hold and deletes the uploaded certificate", async () => {
    stubViewer()
    updateCourse.mockResolvedValueOnce({ status: "not-found" })
    const formData = validFormData()
    formData.set("certificate", pdf())

    const result = await editCourse(formData)

    expect(result).toEqual({
      code: "NOT_FOUND",
      message: "Course not found.",
      status: "error",
    })
    expect(deleteCertificateBlob).toHaveBeenCalledExactlyOnceWith({
      pathname: "certificates/new.pdf",
    })
  })

  it("deletes the uploaded certificate when the write fails", async () => {
    stubViewer()
    updateCourse.mockRejectedValueOnce(new Error("evaluation failed"))
    const formData = validFormData()
    formData.set("certificate", pdf())

    const result = await editCourse(formData)

    expect(result).toMatchObject({ code: "INTERNAL_ERROR", status: "error" })
    expect(deleteCertificateBlob).toHaveBeenCalledExactlyOnceWith({
      pathname: "certificates/new.pdf",
    })
  })

  it("rejects invalid input without saving", async () => {
    stubViewer()
    const formData = validFormData()
    formData.set("hours", "0")

    const result = await editCourse(formData)

    expect(result.status).toBe("error")
    expect(updateCourse).not.toHaveBeenCalled()
  })
})
