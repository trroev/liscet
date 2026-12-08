import { beforeEach, describe, expect, it, vi } from "vitest"

const getSession = vi.fn()
const practitionerByBetterAuthId = vi.fn()
const setDeletedAt = vi.fn()
const findAccounts = vi.fn()
const verify = vi.fn()
const revalidatePath = vi.fn()

vi.mock("server-only", () => ({}))

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}))

vi.mock("next/cache", () => ({
  revalidatePath,
}))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({
  practitionerByBetterAuthId,
  setDeletedAt,
}))

vi.mock("~/features/auth/auth.server", () => ({
  auth: {
    api: { getSession },
    $context: Promise.resolve({
      internalAdapter: { findAccounts },
      password: { verify },
    }),
  },
}))

const stubSession = (userId = "ba-user-1") => {
  getSession.mockResolvedValueOnce({
    user: { id: userId, email: "u@e.co" },
  })
}

const stubUserLookup = () => {
  practitionerByBetterAuthId.mockResolvedValueOnce({
    betterAuthId: "ba-user-1",
    id: "practitioner-1",
    slug: "test-user",
  })
}

describe("deleteAccount", () => {
  beforeEach(() => {
    vi.resetModules()
    getSession.mockReset()
    practitionerByBetterAuthId.mockReset()
    setDeletedAt.mockReset()
    findAccounts.mockReset()
    verify.mockReset()
    revalidatePath.mockReset()
  })

  it("should reject unauthenticated requests", async () => {
    getSession.mockResolvedValueOnce(null)
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ password: "hunter22" })

    expect(result).toEqual({
      code: "UNAUTHENTICATED",
      status: "error",
      message: "You must be signed in.",
    })
    expect(setDeletedAt).not.toHaveBeenCalled()
  })

  it("should reject an empty password without verifying", async () => {
    stubSession()
    stubUserLookup()
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ password: "" })

    expect(result).toEqual({
      code: "INVALID_INPUT",
      status: "error",
      message: "Password is required.",
    })
    expect(findAccounts).not.toHaveBeenCalled()
    expect(setDeletedAt).not.toHaveBeenCalled()
  })

  it("should reject when the user has no credential account", async () => {
    stubSession()
    stubUserLookup()
    findAccounts.mockResolvedValueOnce([
      { providerId: "github", password: null },
    ])
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ password: "hunter22" })

    expect(result).toEqual({
      status: "error",
      message: "Password sign-in is not configured for this account.",
    })
    expect(setDeletedAt).not.toHaveBeenCalled()
  })

  it("should reject an incorrect password without soft-deleting", async () => {
    stubSession()
    stubUserLookup()
    findAccounts.mockResolvedValueOnce([
      { providerId: "credential", password: "hashed" },
    ])
    verify.mockResolvedValueOnce(false)
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ password: "wrong" })

    expect(verify).toHaveBeenCalledWith({ hash: "hashed", password: "wrong" })
    expect(result).toEqual({ status: "error", message: "Incorrect password." })
    expect(setDeletedAt).not.toHaveBeenCalled()
  })

  it("should set deletedAt when the password is correct", async () => {
    stubSession()
    stubUserLookup()
    findAccounts.mockResolvedValueOnce([
      { providerId: "credential", password: "hashed" },
    ])
    verify.mockResolvedValueOnce(true)
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ password: "hunter22" })

    expect(result.status).toBe("success")
    expect(setDeletedAt).toHaveBeenCalledWith(
      expect.objectContaining({
        deletedAt: expect.any(Date),
        practitionerId: "practitioner-1",
      })
    )
    if (result.status === "success") {
      expect(Date.parse(result.data.deletedAt)).not.toBeNaN()
    }
    expect(revalidatePath).toHaveBeenCalledWith("/test-user/settings/account")
  })
})
