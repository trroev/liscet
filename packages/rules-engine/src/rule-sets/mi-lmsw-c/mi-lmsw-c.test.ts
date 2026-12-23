import type { EvaluatedLicense } from "@repo/rules-engine/evaluators/evaluateCourse"
import type { EvaluatedCourse } from "@repo/rules-engine/types/EvaluatedCourse"

import { evaluateCourse } from "@repo/rules-engine/evaluators/evaluateCourse"
import { describe, expect, it } from "vitest"

import { miLmswCRuleSet } from "./index"

const EVALUATED_AT = new Date("2026-01-01T00:00:00.000Z")

const license: EvaluatedLicense = {
  id: "license-1",
  expiresAt: new Date("2028-01-01T00:00:00.000Z"),
}

const buildCourse = (
  overrides: Partial<EvaluatedCourse> = {},
): EvaluatedCourse => ({
  approvingBody: null,
  courseId: "course-1",
  completedAt: new Date("2025-06-01T00:00:00.000Z"),
  hours: 5,
  format: "live",
  subjectCategories: ["ethics"],
  ...overrides,
})

describe("miLmswCRuleSet", () => {
  it("matches the partner-confirmed MI-LMSW-C requirements", () => {
    expect(miLmswCRuleSet).toMatchInlineSnapshot(`
      {
        "acceptedFormats": [
          "live",
          "home-study",
          "in-person",
        ],
        "approvingBodyCaps": [],
        "carryOverMaxHours": null,
        "categoryMinimums": [
          {
            "category": "ethics",
            "minHours": 5,
          },
          {
            "category": "pain-symptom-management",
            "minHours": 2,
          },
          {
            "category": "human-trafficking",
            "minHours": 2,
          },
        ],
        "formatConstraints": [
          {
            "formats": [
              "live",
              "in-person",
            ],
            "hours": 22.5,
            "kind": "min-hours",
          },
        ],
        "licenseType": "LMSW-C",
        "renewalCycleMonths": 36,
        "specialRequirements": [],
        "state": "MI",
        "totalHours": 45,
        "version": 2,
      }
    `)
  })

  it("requires 45 total hours over a 36-month triennial cycle", () => {
    expect(miLmswCRuleSet.totalHours).toBe(45)
    expect(miLmswCRuleSet.renewalCycleMonths).toBe(36)
  })

  it("requires a 5-hour ethics minimum every period", () => {
    expect(miLmswCRuleSet.categoryMinimums).toContainEqual({
      category: "ethics",
      minHours: 5,
    })
  })

  it("requires at least half the hours to be live/synchronous", () => {
    expect(miLmswCRuleSet.formatConstraints).toContainEqual({
      kind: "min-hours",
      formats: ["live", "in-person"],
      hours: 22.5,
    })
  })

  it("credits a qualifying MI-LMSW-C ethics course", () => {
    const result = evaluateCourse({
      course: buildCourse(),
      license,
      ruleSet: miLmswCRuleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result).toEqual({
      courseId: "course-1",
      licenseId: "license-1",
      creditedHours: 5,
      creditedCategories: ["ethics"],
      ruleSetVersion: 2,
      evaluatedAt: EVALUATED_AT,
      completedAt: new Date("2025-06-01T00:00:00.000Z"),
      format: "live",
      approvingBody: null,
    })
  })
})
