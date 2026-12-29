import type { License } from "@repo/db/types/License"
import type { AddLicenseInput } from "./add-license"

import { beforeEach, describe, expect, it, vi } from "vitest"

const viewer = vi.fn()
const saveLicense = vi.fn()

vi.mock("server-only", () => ({}))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({ addLicense: saveLicense }))

vi.mock("~/lib/queries/current-viewer", () => ({ viewer }))

const { addLicense } = await import("./add-license")

const stubViewer = (userId = "user-1"): void => {
  viewer.mockResolvedValueOnce({
    session: { id: userId },
    user: { id: userId },
  })
}

const validInput: AddLicenseInput = {
  expiresAt: "2028-01-31",
  issuedAt: "2026-02-01",
  licenseNumber: " LICSW-42 ",
  licenseOption: "CT-LICSW",
}

const created: License = {
  coTelehealthRegistrationExpiresAt: null,
  coTelehealthRegistrationIsRegistered: false,
  coTelehealthRegistrationRegistrationNumber: null,
  createdAt: new Date("2026-12-09T00:00:00.000Z"),
  expiresAt: new Date("2028-01-31T00:00:00.000Z"),
  id: "license-2",
  issuedAt: new Date("2026-02-01T00:00:00.000Z"),
  licenseNumber: "LICSW-42",
  licenseType: "LICSW",
  practitionerId: "user-1",
  reactivationDate: null,
  state: "CT",
  status: "active",
  updatedAt: new Date("2026-12-09T00:00:00.000Z"),
}

describe("addLicense", () => {
  beforeEach(() => {
    viewer.mockReset()
    saveLicense.mockReset()
  })

  it("rejects unauthenticated requests", async () => {
    viewer.mockResolvedValueOnce(null)

    const result = await addLicense(validInput)

    expect(result).toMatchObject({ code: "UNAUTHENTICATED", status: "error" })
    expect(saveLicense).not.toHaveBeenCalled()
  })

  it("rejects a license type with no shipped Rule Set", async () => {
    stubViewer()

    const result = await addLicense({
      ...validInput,
      // @ts-expect-error -- a client can send any string, whatever the type allows
      licenseOption: "TX-LPC",
    })

    expect(result).toEqual({
      code: "INVALID_INPUT",
      message: "Select a state and license type.",
      status: "error",
    })
    expect(saveLicense).not.toHaveBeenCalled()
  })

  it("rejects an expiration date before the issue date", async () => {
    stubViewer()

    const result = await addLicense({
      ...validInput,
      expiresAt: "2026-01-01",
    })

    expect(result).toEqual({
      code: "INVALID_INPUT",
      message: "Expiration date must be after the issue date.",
      status: "error",
    })
    expect(saveLicense).not.toHaveBeenCalled()
  })

  it("adds the License for the signed-in Practitioner", async () => {
    stubViewer()
    saveLicense.mockResolvedValueOnce({ license: created, status: "ok" })

    const result = await addLicense(validInput)

    expect(saveLicense).toHaveBeenCalledWith({
      db: {},
      license: {
        expiresAt: new Date("2028-01-31"),
        issuedAt: new Date("2026-02-01"),
        licenseNumber: "LICSW-42",
        licenseType: "LICSW",
        state: "CT",
      },
      practitionerId: "user-1",
    })
    expect(result).toMatchObject({
      data: { id: "license-2", licenseType: "LICSW", state: "CT" },
      status: "success",
    })
  })

  it("explains a License the Practitioner already holds", async () => {
    stubViewer()
    saveLicense.mockResolvedValueOnce({ status: "duplicate" })

    const result = await addLicense(validInput)

    expect(result).toEqual({
      code: "DUPLICATE",
      message: "You already have a Connecticut — LICSW license.",
      status: "error",
    })
  })
})
