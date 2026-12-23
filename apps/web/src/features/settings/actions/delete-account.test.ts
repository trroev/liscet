import { beforeEach, describe, expect, it, vi } from "vitest"

const getSession = vi.fn()
const practitionerById = vi.fn()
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
  practitionerById,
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

const HOUR_MS = 3_600_000

const stubSession = ({
  signedInHoursAgo = 1,
  userId = "ba-user-1",
}: {
  signedInHoursAgo?: number
  userId?: string
} = {}) => {
  getSession.mockResolvedValue({
    session: { createdAt: new Date(Date.now() - signedInHoursAgo * HOUR_MS) },
    user: { id: userId, email: "u@e.co" },
  })
}

const stubUserLookup = () => {
  practitionerById.mockResolvedValueOnce({
    email: "u@e.co",
    id: "ba-user-1",
    slug: "test-user",
  })
}

const stubNoPassword = () => {
  findAccounts.mockResolvedValue([{ providerId: "google", password: null }])
}

describe("deleteAccount", () => {
  beforeEach(() => {
    vi.resetModules()
    getSession.mockReset()
    practitionerById.mockReset()
    setDeletedAt.mockReset()
    findAccounts.mockReset()
    verify.mockReset()
    revalidatePath.mockReset()
  })

  it("should reject unauthenticated requests", async () => {
    getSession.mockResolvedValue(null)
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ password: "hunter22" })

    expect(result).toEqual({
      code: "UNAUTHENTICATED",
      status: "error",
      message: "You must be signed in.",
    })
    expect(setDeletedAt).not.toHaveBeenCalled()
  })

  it("should require the password from a Practitioner who has one", async () => {
    stubSession()
    stubUserLookup()
    findAccounts.mockResolvedValue([
      { providerId: "credential", password: "hashed" },
    ])
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ confirmEmail: "u@e.co" })

    expect(result).toEqual({
      status: "error",
      message: "Password is required.",
    })
    expect(verify).not.toHaveBeenCalled()
    expect(setDeletedAt).not.toHaveBeenCalled()
  })

  it("should let a Practitioner without a password confirm with their email after a recent sign-in", async () => {
    stubSession({ signedInHoursAgo: 23 })
    stubUserLookup()
    stubNoPassword()
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ confirmEmail: "  U@E.co " })

    expect(result.status).toBe("success")
    expect(setDeletedAt).toHaveBeenCalledWith(
      expect.objectContaining({ practitionerId: "ba-user-1" }),
    )
  })

  it("should refuse an email that is not the Practitioner's", async () => {
    stubSession()
    stubUserLookup()
    stubNoPassword()
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ confirmEmail: "someone@else.co" })

    expect(result).toEqual({
      status: "error",
      message: "Type your account email exactly as shown.",
    })
    expect(setDeletedAt).not.toHaveBeenCalled()
  })

  it("should ask a Practitioner without a password to sign in again when the sign-in is over a day old", async () => {
    stubSession({ signedInHoursAgo: 25 })
    stubUserLookup()
    stubNoPassword()
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ confirmEmail: "u@e.co" })

    expect(result).toEqual({
      status: "error",
      message:
        "For your security, sign out and sign in again, then delete your account.",
    })
    expect(setDeletedAt).not.toHaveBeenCalled()
  })

  it("should reject an incorrect password without soft-deleting", async () => {
    stubSession()
    stubUserLookup()
    findAccounts.mockResolvedValue([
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
    findAccounts.mockResolvedValue([
      { providerId: "credential", password: "hashed" },
    ])
    verify.mockResolvedValueOnce(true)
    const { deleteAccount } = await import("./delete-account")

    const result = await deleteAccount({ password: "hunter22" })

    expect(result.status).toBe("success")
    expect(setDeletedAt).toHaveBeenCalledWith(
      expect.objectContaining({
        deletedAt: expect.any(Date),
        practitionerId: "ba-user-1",
      }),
    )
    if (result.status === "success") {
      expect(Date.parse(result.data.deletedAt)).not.toBeNaN()
    }
    expect(revalidatePath).toHaveBeenCalledWith("/test-user/settings/account")
  })
})
