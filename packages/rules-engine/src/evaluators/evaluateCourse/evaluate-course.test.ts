import type { EvaluatedCourse } from "@repo/rules-engine/types/EvaluatedCourse"
import type { RuleSet } from "@repo/rules-engine/types/RuleSet"
import { describe, expect, it } from "vitest"
import { evaluateCourse } from "./index"

const EVALUATED_AT = new Date("2026-01-01T00:00:00.000Z")

const license = {
  id: "license-1",
  expiresAt: new Date("2027-01-01T00:00:00.000Z"),
  renewalCycleMonths: 24,
}

const ruleSet: RuleSet = {
  state: "CA",
  licenseType: "LCSW",
  version: 3,
  renewalCycleMonths: 24,
  totalHours: 36,
  acceptedFormats: ["live", "in-person"],
  categoryMinimums: [
    { category: "general", minHours: 20 },
    { category: "law-and-ethics", minHours: 6 },
  ],
  formatConstraints: [],
  approvingBodyCaps: [],
  specialRequirements: [],
  carryOverMaxHours: null,
}

const buildCourse = (
  overrides: Partial<EvaluatedCourse> = {}
): EvaluatedCourse => ({
  courseId: "course-1",
  completedAt: new Date("2025-06-01T00:00:00.000Z"),
  hours: 10,
  format: "live",
  subjectCategories: ["general"],
  ...overrides,
})

describe("evaluateCourse", () => {
  it("credits a qualifying course", () => {
    const result = evaluateCourse({
      course: buildCourse(),
      license,
      ruleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result).toEqual({
      courseId: "course-1",
      licenseId: "license-1",
      creditedHours: 10,
      creditedCategories: ["general"],
      ruleSetVersion: 3,
      evaluatedAt: EVALUATED_AT,
      completedAt: new Date("2025-06-01T00:00:00.000Z"),
      format: "live",
      approvingBody: null,
    })
  })

  it("returns null when the format is not accepted", () => {
    const result = evaluateCourse({
      course: buildCourse({ format: "home-study" }),
      license,
      ruleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result).toBeNull()
  })

  it("credits a course with no category the rule set requires toward the total only", () => {
    const result = evaluateCourse({
      course: buildCourse({ subjectCategories: ["clinical", "telehealth"] }),
      license,
      ruleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result).toMatchObject({ creditedCategories: [], creditedHours: 10 })
  })

  it("credits an uncategorised course toward the total only", () => {
    const result = evaluateCourse({
      course: buildCourse({ subjectCategories: [] }),
      license,
      ruleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result).toMatchObject({ creditedCategories: [], creditedHours: 10 })
  })

  it("returns null for a course from before the cycle when the rule set allows no carry-over", () => {
    const result = evaluateCourse({
      course: buildCourse({
        completedAt: new Date("2024-11-01T00:00:00.000Z"),
      }),
      license,
      ruleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result).toBeNull()
  })

  it("credits a course tagged with a special-requirement category", () => {
    const specialRuleSet: RuleSet = {
      ...ruleSet,
      specialRequirements: [
        {
          category: "suicide-risk",
          minHours: 6,
          recurrence: "one-time",
          effectiveFrom: "2021-01-01",
        },
      ],
    }
    const result = evaluateCourse({
      course: buildCourse({ subjectCategories: ["suicide-risk"] }),
      license,
      ruleSet: specialRuleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result?.creditedCategories).toEqual(["suicide-risk"])
  })

  it("returns null when the course has zero hours", () => {
    const result = evaluateCourse({
      course: buildCourse({ hours: 0 }),
      license,
      ruleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result).toBeNull()
  })

  it("caps a carried-over course's hours at carryOverMaxHours", () => {
    const cappedRuleSet: RuleSet = { ...ruleSet, carryOverMaxHours: 4 }
    const result = evaluateCourse({
      course: buildCourse({
        completedAt: new Date("2024-11-01T00:00:00.000Z"),
        hours: 10,
      }),
      license,
      ruleSet: cappedRuleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result?.creditedHours).toBe(4)
  })

  it("does not cap a current-cycle course of the same hours", () => {
    const cappedRuleSet: RuleSet = { ...ruleSet, carryOverMaxHours: 4 }
    const result = evaluateCourse({
      course: buildCourse({
        completedAt: new Date("2025-06-01T00:00:00.000Z"),
        hours: 10,
      }),
      license,
      ruleSet: cappedRuleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result?.creditedHours).toBe(10)
  })

  it("derives the cycle start in UTC at a month boundary (no local-time drift)", () => {
    // expiresAt Mar 31 − 1 month clamps to Feb 28 in UTC. The old local-time
    // setMonth math overflowed Feb 31 into early March, which would have placed
    // this Mar 1 course in the *prior* cycle and capped it. UTC keeps it current.
    const cappedRuleSet: RuleSet = { ...ruleSet, carryOverMaxHours: 4 }
    const result = evaluateCourse({
      course: buildCourse({
        completedAt: new Date("2026-03-01T00:00:00.000Z"),
        hours: 10,
      }),
      license: {
        id: "license-1",
        expiresAt: new Date("2026-03-31T12:00:00.000Z"),
        renewalCycleMonths: 1,
      },
      ruleSet: cappedRuleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result?.creditedHours).toBe(10)
  })

  it("falls back to the rule set's cycle length when the license field is unset", () => {
    const cappedRuleSet: RuleSet = { ...ruleSet, carryOverMaxHours: 4 }
    const result = evaluateCourse({
      course: buildCourse({
        completedAt: new Date("2024-12-31T00:00:00.000Z"),
        hours: 10,
      }),
      license: {
        id: "license-1",
        expiresAt: new Date("2027-01-01T00:00:00.000Z"),
      },
      ruleSet: cappedRuleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result?.creditedHours).toBe(4)
  })

  it("normalizes raw tags and drops unrecognized ones", () => {
    const result = evaluateCourse({
      course: buildCourse({
        subjectCategories: [" General ", "Law-And-Ethics", "made-up"],
      }),
      license,
      ruleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result?.creditedCategories).toEqual(["general", "law-and-ethics"])
  })
})
