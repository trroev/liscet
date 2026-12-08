import type { License } from "@repo/db/types/License"
import { beforeEach, describe, expect, it, vi } from "vitest"

const licenses = vi.fn()
const forPractitioner = vi.fn(() => ({ licenses }))

vi.mock("server-only", () => ({}))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({ forPractitioner }))

const license: License = {
  coTelehealthRegistrationExpiresAt: null,
  coTelehealthRegistrationIsRegistered: false,
  coTelehealthRegistrationRegistrationNumber: null,
  createdAt: new Date("2025-03-01T00:00:00.000Z"),
  expiresAt: new Date("2027-03-01T00:00:00.000Z"),
  id: "license-1",
  issuedAt: new Date("2025-03-01T00:00:00.000Z"),
  licenseNumber: "ABC-123",
  licenseType: "LCSW",
  practitionerId: "user-1",
  reactivationDate: null,
  renewalCycleMonths: null,
  state: "CA",
  status: "active",
  updatedAt: new Date("2025-03-01T00:00:00.000Z"),
}

describe("getLicensesData", () => {
  beforeEach(() => {
    licenses.mockReset()
    forPractitioner.mockClear()
  })

  it("reads the practitioner's licenses", async () => {
    licenses.mockResolvedValueOnce([])
    const { getLicensesData } = await import("./get-licenses-data")

    await getLicensesData("user-1")

    expect(forPractitioner).toHaveBeenCalledWith(
      expect.objectContaining({ practitionerId: "user-1" })
    )
  })

  it("maps licenses to views with ISO dates and defaults a missing renewal cycle to 24", async () => {
    licenses.mockResolvedValueOnce([license])
    const { getLicensesData } = await import("./get-licenses-data")

    const { licenses: views } = await getLicensesData("user-1")

    expect(views).toEqual([
      {
        expiresAt: "2027-03-01T00:00:00.000Z",
        id: "license-1",
        issuedAt: "2025-03-01T00:00:00.000Z",
        licenseNumber: "ABC-123",
        licenseType: "LCSW",
        renewalCycleMonths: 24,
        state: "CA",
        status: "active",
      },
    ])
  })
})
