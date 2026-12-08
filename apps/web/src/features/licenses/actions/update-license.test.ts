import type { License } from "@repo/db/types/License"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UpdateLicenseInput } from "./update-license"

const viewer = vi.fn()
const saveLicense = vi.fn()

vi.mock("server-only", () => ({}))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({ updateLicense: saveLicense }))

vi.mock("payload", () => ({ getPayload: vi.fn(async () => ({})) }))

vi.mock("~/payload.config", () => ({ default: {} }))

vi.mock("~/lib/queries/current-viewer", () => ({ viewer }))

const { updateLicense } = await import("./update-license")

const stubViewer = (userId = "user-1"): void => {
  viewer.mockResolvedValueOnce({
    session: { id: userId },
    user: { id: userId },
  })
}

const validInput: UpdateLicenseInput = {
  expiresAt: "2028-01-01",
  licenseId: "license-1",
  renewalCycleMonths: 24,
}

const updated: License = {
  coTelehealthRegistrationExpiresAt: null,
  coTelehealthRegistrationIsRegistered: false,
  coTelehealthRegistrationRegistrationNumber: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  expiresAt: new Date("2028-01-01T00:00:00.000Z"),
  id: "license-1",
  issuedAt: new Date("2026-01-01T00:00:00.000Z"),
  licenseNumber: "ABC-123",
  licenseType: "LCSW",
  practitionerId: "user-1",
  reactivationDate: null,
  renewalCycleMonths: 24,
  state: "CA",
  status: "active",
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
}

describe("updateLicense", () => {
  beforeEach(() => {
    viewer.mockReset()
    saveLicense.mockReset()
  })

  it("rejects unauthenticated requests", async () => {
    viewer.mockResolvedValueOnce(null)
    const result = await updateLicense(validInput)
    expect(result).toMatchObject({ code: "UNAUTHENTICATED", status: "error" })
    expect(saveLicense).not.toHaveBeenCalled()
  })

  it("rejects an unsupported renewal cycle", async () => {
    stubViewer()
    const result = await updateLicense({
      ...validInput,
      renewalCycleMonths: 18,
    })
    expect(result).toMatchObject({ code: "INVALID_INPUT", status: "error" })
    expect(saveLicense).not.toHaveBeenCalled()
  })

  it("returns NOT_FOUND when the viewer holds no such license", async () => {
    stubViewer()
    saveLicense.mockResolvedValueOnce(null)
    const result = await updateLicense(validInput)
    expect(result).toMatchObject({ code: "NOT_FOUND", status: "error" })
  })

  it("updates the viewer's license and returns its view", async () => {
    stubViewer("user-1")
    saveLicense.mockResolvedValueOnce(updated)
    const result = await updateLicense(validInput)
    expect(saveLicense).toHaveBeenCalledWith(
      expect.objectContaining({
        licenseId: "license-1",
        practitionerId: "user-1",
        values: {
          expiresAt: new Date("2028-01-01T00:00:00.000Z"),
          renewalCycleMonths: 24,
        },
      })
    )
    expect(result).toEqual({
      data: {
        expiresAt: "2028-01-01T00:00:00.000Z",
        id: "license-1",
        issuedAt: "2026-01-01T00:00:00.000Z",
        licenseNumber: "ABC-123",
        licenseType: "LCSW",
        renewalCycleMonths: 24,
        state: "CA",
        status: "active",
      },
      status: "success",
    })
  })
})
