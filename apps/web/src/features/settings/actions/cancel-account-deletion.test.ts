import { beforeEach, describe, expect, it, vi } from "vitest"

const getSession = vi.fn()
const practitionerByBetterAuthId = vi.fn()
const setDeletedAt = vi.fn()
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
  auth: { api: { getSession } },
}))

describe("cancelAccountDeletion", () => {
  beforeEach(() => {
    vi.resetModules()
    getSession.mockReset()
    practitionerByBetterAuthId.mockReset()
    setDeletedAt.mockReset()
    revalidatePath.mockReset()
  })

  it("should reject unauthenticated requests", async () => {
    getSession.mockResolvedValueOnce(null)
    const { cancelAccountDeletion } = await import("./cancel-account-deletion")

    const result = await cancelAccountDeletion()

    expect(result).toEqual({
      code: "UNAUTHENTICATED",
      status: "error",
      message: "You must be signed in.",
    })
    expect(setDeletedAt).not.toHaveBeenCalled()
  })

  it("should clear deletedAt for the signed-in user", async () => {
    getSession.mockResolvedValueOnce({
      user: { id: "ba-user-1", email: "u@e.co" },
    })
    practitionerByBetterAuthId.mockResolvedValueOnce({
      id: "payload-user-1",
      slug: "test-user",
    })
    const { cancelAccountDeletion } = await import("./cancel-account-deletion")

    const result = await cancelAccountDeletion()

    expect(result).toEqual({ status: "success", data: undefined })
    expect(setDeletedAt).toHaveBeenCalledWith(
      expect.objectContaining({
        deletedAt: null,
        practitionerId: "payload-user-1",
      })
    )
    expect(revalidatePath).toHaveBeenCalledWith("/test-user/settings/account")
  })
})
