import { beforeEach, describe, expect, it, vi } from "vitest"

const getSession = vi.fn()
const practitionerById = vi.fn()
const put = vi.fn()
const sendEmail = vi.fn()

vi.mock("server-only", () => ({}))

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({
  forPractitioner: () => ({
    courses: async () => [],
    creditsForCourses: async () => [],
    licenses: async () => [],
  }),
  practitionerById,
}))

vi.mock("~/features/auth/auth.server", () => ({
  auth: { api: { getSession } },
}))

vi.mock("@vercel/blob", () => ({ put }))

vi.mock("@repo/emails/send", () => ({ sendEmail }))

vi.mock("@repo/env/app", () => ({
  env: { BASE_URL: "https://liscet.test" },
}))

vi.mock("@repo/env/auth", () => ({
  env: { BETTER_AUTH_SECRET: "test-secret" },
}))

vi.mock("@repo/env/blob", () => ({
  env: { BLOB_PRIVATE_READ_WRITE_TOKEN: "private-blob-token" },
}))

describe("requestDataExport", () => {
  beforeEach(() => {
    vi.resetModules()
    getSession.mockReset()
    practitionerById.mockReset()
    put.mockReset()
    sendEmail.mockReset()
  })

  it("should reject unauthenticated requests", async () => {
    getSession.mockResolvedValueOnce(null)
    const { requestDataExport } = await import("./request-data-export")

    const result = await requestDataExport()

    expect(result).toEqual({
      code: "UNAUTHENTICATED",
      status: "error",
      message: "You must be signed in.",
    })
    expect(put).not.toHaveBeenCalled()
    expect(sendEmail).not.toHaveBeenCalled()
  })

  it("should upload a private blob and email a signed download link", async () => {
    getSession.mockResolvedValueOnce({
      user: { id: "ba-user-1", email: "u@e.co" },
    })
    practitionerById.mockResolvedValueOnce({
      email: "u@e.co",
      id: "practitioner-1",
    })
    put.mockResolvedValueOnce({
      pathname: "data-exports/practitioner-1/export-abc123.json",
      url: "https://blob.example/data-exports/practitioner-1/export-abc123.json",
    })
    sendEmail.mockResolvedValueOnce({ data: { id: "email-1" }, error: null })
    const { requestDataExport } = await import("./request-data-export")

    const result = await requestDataExport()

    expect(result).toEqual({ status: "success", data: undefined })
    expect(put).toHaveBeenCalledTimes(1)
    expect(put).toHaveBeenCalledWith(
      "data-exports/practitioner-1/export.json",
      expect.any(String),
      {
        access: "private",
        addRandomSuffix: true,
        contentType: "application/json",
        token: "private-blob-token",
      }
    )

    expect(sendEmail).toHaveBeenCalledTimes(1)
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: "Your Liscet data export",
        to: "u@e.co",
      })
    )
  })
})
