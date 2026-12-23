import type { ProgressSummary } from "@repo/rules-engine/types/ProgressSummary"

import { beforeEach, describe, expect, it, vi } from "vitest"

const activeLicenses = vi.fn()
const courses = vi.fn()
const creditsForLicense = vi.fn()
const forPractitioner = vi.fn(() => ({
  activeLicenses,
  courses,
  creditsForLicense,
}))
const summarizeLicenseFromRows = vi.fn()

vi.mock("server-only", () => ({}))
vi.mock("@repo/db/client", () => ({ db: {} }))
vi.mock("@repo/db/practitioner", () => ({ forPractitioner }))
vi.mock("@repo/db/evaluation", () => ({ summarizeLicenseFromRows }))

const { getDashboardData } = await import("./get-dashboard-data")

const SUMMARY = { isComplete: false } as ProgressSummary
const TODAY = new Date("2026-06-11T00:00:00.000Z")

const license = {
  id: "license-1",
  licenseNumber: "ABC-123",
  licenseType: "LCSW",
  state: "CA",
}

beforeEach(() => {
  activeLicenses.mockReset()
  courses.mockReset()
  courses.mockResolvedValue([])
  creditsForLicense.mockReset()
  forPractitioner.mockClear()
  summarizeLicenseFromRows.mockReset()
})

describe("getDashboardData", () => {
  it("summarizes each of the practitioner's active licenses from its own credits", async () => {
    const creditRows = [{ id: "credit-1" }]
    activeLicenses.mockResolvedValueOnce([license])
    creditsForLicense.mockResolvedValueOnce(creditRows)
    summarizeLicenseFromRows.mockReturnValueOnce(SUMMARY)

    const data = await getDashboardData("practitioner-1", TODAY)

    expect(forPractitioner).toHaveBeenCalledWith(
      expect.objectContaining({ practitionerId: "practitioner-1" }),
    )
    expect(creditsForLicense).toHaveBeenCalledWith("license-1")
    expect(summarizeLicenseFromRows).toHaveBeenCalledWith({
      creditRows,
      license,
      today: TODAY,
    })
    expect(data.licenses).toEqual([
      {
        id: "license-1",
        licenseNumber: "ABC-123",
        licenseType: "LCSW",
        state: "CA",
        summary: SUMMARY,
      },
    ])
  })

  it("passes a null summary through when no rule set ships", async () => {
    activeLicenses.mockResolvedValueOnce([license])
    creditsForLicense.mockResolvedValueOnce([])
    summarizeLicenseFromRows.mockReturnValueOnce(null)

    const data = await getDashboardData("practitioner-1", TODAY)

    expect(data.licenses[0]?.summary).toBeNull()
  })

  it("reports whether the practitioner has logged any courses", async () => {
    activeLicenses.mockResolvedValueOnce([])
    courses.mockResolvedValueOnce([{ id: "course-1" }])

    const data = await getDashboardData("practitioner-1", TODAY)

    expect(data.hasCourses).toBe(true)
  })
})
