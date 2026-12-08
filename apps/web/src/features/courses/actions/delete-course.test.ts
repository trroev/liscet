import { beforeEach, describe, expect, it, vi } from "vitest"

const viewer = vi.fn()
const deleteCourseRow = vi.fn()
const deleteCertificateBlob = vi.fn()

vi.mock("server-only", () => ({}))

vi.mock("~/lib/queries/current-viewer", () => ({ viewer }))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({ deleteCourse: deleteCourseRow }))

vi.mock("../lib/certificate-blob", () => ({ deleteCertificateBlob }))

const { deleteCourse } = await import("./delete-course")

const stubViewer = (): void => {
  viewer.mockResolvedValueOnce({
    session: { id: "user-1" },
    user: { id: "user-1" },
  })
}

describe("deleteCourse", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("deletes the signed-in Practitioner's Course, then its certificate blob", async () => {
    stubViewer()
    deleteCourseRow.mockResolvedValueOnce({
      certificateBlobPathname: "certificates/ethics.pdf",
    })

    const result = await deleteCourse("course-1")

    expect(result).toEqual({ data: undefined, status: "success" })
    expect(deleteCourseRow).toHaveBeenCalledWith(
      expect.objectContaining({
        courseId: "course-1",
        practitionerId: "user-1",
      })
    )
    expect(deleteCertificateBlob).toHaveBeenCalledWith({
      pathname: "certificates/ethics.pdf",
    })
  })

  it("deletes no blob for a Course without a certificate", async () => {
    stubViewer()
    deleteCourseRow.mockResolvedValueOnce({ certificateBlobPathname: null })

    expect(await deleteCourse("course-1")).toEqual({
      data: undefined,
      status: "success",
    })
    expect(deleteCertificateBlob).not.toHaveBeenCalled()
  })

  it("reports a Course the Practitioner does not hold as not found", async () => {
    stubViewer()
    deleteCourseRow.mockResolvedValueOnce(null)

    expect(await deleteCourse("course-1")).toEqual({
      message: "Course not found.",
      status: "error",
    })
    expect(deleteCertificateBlob).not.toHaveBeenCalled()
  })
})
