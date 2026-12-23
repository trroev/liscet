import type { CourseCreditResult } from "@repo/rules-engine/types/CourseCreditResult"
import type { HourCap } from "./index"

import { describe, expect, it } from "vitest"

import { hoursWithinCaps } from "./index"

const buildCredit = (
  overrides: Partial<CourseCreditResult>,
): CourseCreditResult => ({
  courseId: "course-1",
  licenseId: "license-1",
  creditedHours: 1,
  creditedCategories: [],
  ruleSetVersion: 1,
  evaluatedAt: new Date("2025-06-01T00:00:00.000Z"),
  completedAt: new Date("2025-03-01T00:00:00.000Z"),
  format: "live",
  approvingBody: null,
  ...overrides,
})

const homeStudyCap: HourCap = {
  limitHours: 10,
  covers: (credit) => credit.format === "home-study",
}

const apaCap: HourCap = {
  limitHours: 5,
  covers: (credit) => credit.approvingBody === "APA",
}

describe("hoursWithinCaps", () => {
  it("counts every hour when there are no caps", () => {
    const credits = [
      buildCredit({ creditedHours: 12, format: "home-study" }),
      buildCredit({ creditedHours: 3 }),
    ]

    expect(hoursWithinCaps({ credits, caps: [] })).toBe(15)
  })

  it("counts every hour up to and including the cap", () => {
    const credits = [
      buildCredit({ creditedHours: 10, format: "home-study" }),
      buildCredit({ creditedHours: 3 }),
    ]

    expect(hoursWithinCaps({ credits, caps: [homeStudyCap] })).toBe(13)
  })

  it("leaves out the hours over a cap, summed across Courses", () => {
    const credits = [
      buildCredit({ creditedHours: 8, format: "home-study" }),
      buildCredit({ creditedHours: 6, format: "home-study" }),
      buildCredit({ creditedHours: 3 }),
    ]

    expect(hoursWithinCaps({ credits, caps: [homeStudyCap] })).toBe(13)
  })

  it("adds a cap to the hours outside it without floating-point noise", () => {
    const credits = [
      buildCredit({ creditedHours: 1, approvingBody: "APA" }),
      buildCredit({ creditedHours: 0.2 }),
    ]
    const caps = [{ ...apaCap, limitHours: 0.1 }]

    expect(hoursWithinCaps({ credits, caps })).toBe(0.3)
  })

  it("leaves out the excess of each cap when they cover different Courses", () => {
    const credits = [
      buildCredit({ creditedHours: 12, format: "home-study" }),
      buildCredit({ creditedHours: 8, approvingBody: "APA" }),
    ]

    expect(hoursWithinCaps({ credits, caps: [homeStudyCap, apaCap] })).toBe(15)
  })

  it("leaves out hours over two caps once", () => {
    const credits = [
      buildCredit({
        creditedHours: 12,
        format: "home-study",
        approvingBody: "APA",
      }),
    ]

    expect(hoursWithinCaps({ credits, caps: [homeStudyCap, apaCap] })).toBe(5)
  })

  it("counts the most hours the caps allow, whatever the Course order", () => {
    const credits = [
      buildCredit({
        creditedHours: 5,
        format: "home-study",
        approvingBody: "APA",
      }),
      buildCredit({ creditedHours: 10, format: "home-study" }),
      buildCredit({ creditedHours: 5, approvingBody: "APA" }),
    ]
    const caps = [homeStudyCap, apaCap]

    expect(hoursWithinCaps({ credits, caps })).toBe(15)
    expect(hoursWithinCaps({ credits: [...credits].reverse(), caps })).toBe(15)
  })
})
