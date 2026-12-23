import { APIError } from "better-auth/api"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getSession = vi.fn()
const setPasswordApi = vi.fn()
const practitionerById = vi.fn()
const revalidatePath = vi.fn()
const requestHeaders = new Headers({ cookie: "session=abc" })

vi.mock("server-only", () => ({}))

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => requestHeaders),
}))

vi.mock("next/cache", () => ({ revalidatePath }))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({ practitionerById }))

vi.mock("~/features/auth/auth.server", () => ({
  auth: { api: { getSession, setPassword: setPasswordApi } },
}))

const stubSignedIn = () => {
  getSession.mockResolvedValueOnce({
    user: { id: "ba-user-1", email: "u@e.co" },
  })
  practitionerById.mockResolvedValueOnce({ id: "ba-user-1", slug: "test-user" })
}

describe("setPassword", () => {
  beforeEach(() => {
    vi.resetModules()
    getSession.mockReset()
    setPasswordApi.mockReset()
    practitionerById.mockReset()
    revalidatePath.mockReset()
  })

  it("should reject unauthenticated requests", async () => {
    getSession.mockResolvedValueOnce(null)
    const { setPassword } = await import("./set-password")

    const result = await setPassword({ newPassword: "hunter2222" })

    expect(result).toMatchObject({ code: "UNAUTHENTICATED", status: "error" })
    expect(setPasswordApi).not.toHaveBeenCalled()
  })

  it("should reject a short password without calling better-auth", async () => {
    stubSignedIn()
    const { setPassword } = await import("./set-password")

    const result = await setPassword({ newPassword: "short" })

    expect(result).toEqual({
      code: "INVALID_INPUT",
      status: "error",
      message: "Password must be at least 8 characters.",
    })
    expect(setPasswordApi).not.toHaveBeenCalled()
  })

  it("should set the password for the signed-in session and refresh account settings", async () => {
    stubSignedIn()
    setPasswordApi.mockResolvedValueOnce({ status: true })
    const { setPassword } = await import("./set-password")

    const result = await setPassword({ newPassword: "hunter2222" })

    expect(result).toEqual({ status: "success", data: undefined })
    expect(setPasswordApi).toHaveBeenCalledWith({
      body: { newPassword: "hunter2222" },
      headers: requestHeaders,
    })
    expect(revalidatePath).toHaveBeenCalledWith("/test-user/settings/account")
  })

  it("should explain when the account already has a password", async () => {
    stubSignedIn()
    setPasswordApi.mockRejectedValueOnce(
      APIError.from("BAD_REQUEST", {
        code: "PASSWORD_ALREADY_SET",
        message: "User already has a password set",
      }),
    )
    const { setPassword } = await import("./set-password")

    const result = await setPassword({ newPassword: "hunter2222" })

    expect(result).toEqual({
      status: "error",
      message: "This account already has a password.",
    })
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})
