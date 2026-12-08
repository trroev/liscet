import { beforeEach, describe, expect, it, vi } from "vitest"
import type { CompleteOnboardingInput } from "./complete-onboarding"

const getSession = vi.fn()
const practitionerByBetterAuthId = vi.fn()
const slugTaken = vi.fn()
const saveOnboarding = vi.fn()

vi.mock("server-only", () => ({}))

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({
  completeOnboarding: saveOnboarding,
  practitionerByBetterAuthId,
  slugTaken,
}))

vi.mock("~/features/auth/auth.server", () => ({
  auth: { api: { getSession } },
}))

const stubSession = (userId = "ba-user-1"): void => {
  getSession.mockResolvedValueOnce({ user: { id: userId, email: "u@e.co" } })
}

const stubViewerLookup = (userId = "practitioner-1"): void => {
  practitionerByBetterAuthId.mockResolvedValueOnce({ id: userId })
}

const validInput: CompleteOnboardingInput = {
  expiresAt: "2028-01-01",
  issuedAt: "2026-01-01",
  licenseNumber: "ABC-123",
  licenseOption: "CA-LCSW",
  slug: "trevor-mathiak",
}

describe("completeOnboarding", () => {
  beforeEach(() => {
    vi.resetModules()
    getSession.mockReset()
    practitionerByBetterAuthId.mockReset()
    slugTaken.mockReset()
    saveOnboarding.mockReset()
  })

  it("rejects unauthenticated requests", async () => {
    getSession.mockResolvedValueOnce(null)
    const { completeOnboarding } = await import("./complete-onboarding")
    const result = await completeOnboarding(validInput)
    expect(result.status).toBe("error")
    if (result.status === "error") {
      expect(result.code).toBe("UNAUTHENTICATED")
    }
    expect(saveOnboarding).not.toHaveBeenCalled()
  })

  it("rejects reserved slugs with a suggestion", async () => {
    stubSession()
    stubViewerLookup()
    slugTaken.mockResolvedValueOnce(false)
    const { completeOnboarding } = await import("./complete-onboarding")
    const result = await completeOnboarding({ ...validInput, slug: "admin" })
    expect(result.status).toBe("error")
    if (result.status === "error") {
      expect(result.code).toBe("SLUG_RESERVED")
      expect(result.suggestion).toBe("admin-2")
    }
    expect(saveOnboarding).not.toHaveBeenCalled()
  })

  it("rejects taken slugs with a suggestion", async () => {
    stubSession()
    stubViewerLookup()
    saveOnboarding.mockResolvedValueOnce({ status: "slug-taken" })
    slugTaken.mockResolvedValueOnce(false)
    const { completeOnboarding } = await import("./complete-onboarding")
    const result = await completeOnboarding(validInput)
    expect(result.status).toBe("error")
    if (result.status === "error") {
      expect(result.code).toBe("SLUG_TAKEN")
      expect(result.suggestion).toBe("trevor-mathiak-2")
    }
  })

  it("rejects expiration on or before issue date", async () => {
    stubSession()
    stubViewerLookup()
    const { completeOnboarding } = await import("./complete-onboarding")
    const result = await completeOnboarding({
      ...validInput,
      expiresAt: "2026-01-01",
      issuedAt: "2026-01-01",
    })
    expect(result.status).toBe("error")
    if (result.status === "error") {
      expect(result.code).toBe("INVALID_INPUT")
    }
    expect(saveOnboarding).not.toHaveBeenCalled()
  })

  it("sets the slug and creates the first license on success", async () => {
    stubSession()
    stubViewerLookup("practitioner-1")
    saveOnboarding.mockResolvedValueOnce({ license: {}, status: "ok" })
    const { completeOnboarding } = await import("./complete-onboarding")
    const result = await completeOnboarding(validInput)
    expect(result).toEqual({
      data: { userSlug: "trevor-mathiak" },
      status: "success",
    })
    expect(saveOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({
        license: {
          expiresAt: new Date("2028-01-01T00:00:00.000Z"),
          issuedAt: new Date("2026-01-01T00:00:00.000Z"),
          licenseNumber: "ABC-123",
          licenseType: "LCSW",
          state: "CA",
        },
        practitionerId: "practitioner-1",
        slug: "trevor-mathiak",
      })
    )
  })
})
