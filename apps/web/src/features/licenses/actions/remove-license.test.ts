import { beforeEach, describe, expect, it, vi } from "vitest"

const viewer = vi.fn()
const deleteLicense = vi.fn()

vi.mock("server-only", () => ({}))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({ removeLicense: deleteLicense }))

vi.mock("~/lib/queries/current-viewer", () => ({ viewer }))

const { removeLicense } = await import("./remove-license")

const stubViewer = (userId = "user-1"): void => {
  viewer.mockResolvedValueOnce({
    session: { id: userId },
    user: { id: userId },
  })
}

describe("removeLicense", () => {
  beforeEach(() => {
    viewer.mockReset()
    deleteLicense.mockReset()
  })

  it("rejects unauthenticated requests", async () => {
    viewer.mockResolvedValueOnce(null)

    const result = await removeLicense({ licenseId: "license-1" })

    expect(result).toMatchObject({ code: "UNAUTHENTICATED", status: "error" })
    expect(deleteLicense).not.toHaveBeenCalled()
  })

  it("removes the signed-in Practitioner's License", async () => {
    stubViewer()
    deleteLicense.mockResolvedValueOnce(true)

    const result = await removeLicense({ licenseId: "license-1" })

    expect(deleteLicense).toHaveBeenCalledWith({
      db: {},
      licenseId: "license-1",
      practitionerId: "user-1",
    })
    expect(result).toEqual({ data: undefined, status: "success" })
  })

  it("reports a License the Practitioner does not hold", async () => {
    stubViewer()
    deleteLicense.mockResolvedValueOnce(false)

    const result = await removeLicense({ licenseId: "someone-elses" })

    expect(result).toEqual({
      code: "NOT_FOUND",
      message: "License not found.",
      status: "error",
    })
  })
})
