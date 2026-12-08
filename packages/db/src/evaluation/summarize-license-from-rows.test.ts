import { describe, expect, it } from "vitest"
import type { CourseCredit } from "../types/CourseCredit"
import type { License } from "../types/License"
import { summarizeLicenseFromRows } from "./summarize-license-from-rows"

const license = (overrides: Partial<License> = {}): License => ({
  coTelehealthRegistrationExpiresAt: null,
  coTelehealthRegistrationIsRegistered: false,
  coTelehealthRegistrationRegistrationNumber: null,
  createdAt: new Date("2024-01-01T00:00:00.000Z"),
  expiresAt: new Date("2026-01-01T00:00:00.000Z"),
  id: "license-1",
  issuedAt: new Date("2024-01-01T00:00:00.000Z"),
  licenseNumber: "LCSW-123",
  licenseType: "LCSW",
  practitionerId: "user-1",
  reactivationDate: null,
  state: "CA",
  status: "active",
  updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  ...overrides,
})

const credit = (overrides: Partial<CourseCredit> = {}): CourseCredit => ({
  approvingBody: "APA",
  completedAt: new Date("2025-06-01T00:00:00.000Z"),
  courseId: "course-1",
  createdAt: new Date("2025-06-02T00:00:00.000Z"),
  creditedCategories: ["law-and-ethics"],
  creditedHours: 4,
  evaluatedAt: new Date("2025-06-02T00:00:00.000Z"),
  format: "live",
  id: "credit-1",
  licenseId: "license-1",
  ruleSetKey: "CA-LCSW",
  ruleSetVersion: 1,
  updatedAt: new Date("2025-06-02T00:00:00.000Z"),
  ...overrides,
})

describe("summarizeLicenseFromRows", () => {
  it("summarizes a License's Course Credits against its Rule Set", () => {
    const summary = summarizeLicenseFromRows({
      creditRows: [
        credit(),
        credit({ creditedCategories: [], creditedHours: 2, id: "credit-2" }),
      ],
      license: license(),
      today: new Date("2025-07-01T00:00:00.000Z"),
    })

    expect(summary).toMatchObject({
      requiredHours: 36,
      totalCreditedHours: 6,
    })
    expect(summary?.categoryProgress).toContainEqual({
      category: "law-and-ethics",
      credited: 4,
      required: 6,
    })
  })

  it.each([
    {
      licenseType: "LICSW",
      renewsAt: new Date("2026-01-01T00:00:00.000Z"),
      state: "CT",
    },
    {
      licenseType: "LMSW-C",
      renewsAt: new Date("2028-01-01T00:00:00.000Z"),
      state: "MI",
    },
  ] as const)(
    "renews a $state License on its Rule Set's cycle",
    ({ licenseType, renewsAt, state }) => {
      const summary = summarizeLicenseFromRows({
        creditRows: [],
        license: license({
          issuedAt: new Date("2025-01-01T00:00:00.000Z"),
          licenseType,
          state,
        }),
        today: new Date("2025-07-01T00:00:00.000Z"),
      })

      expect(summary?.renewsAt).toEqual(renewsAt)
    }
  )

  it("returns null when no Rule Set ships for the License", () => {
    const summary = summarizeLicenseFromRows({
      creditRows: [],
      license: license({ licenseType: "LICSW" }),
      today: new Date("2025-07-01T00:00:00.000Z"),
    })

    expect(summary).toBeNull()
  })
})
