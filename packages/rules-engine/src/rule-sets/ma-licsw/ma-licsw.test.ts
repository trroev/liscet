import type { EvaluatedLicense } from "@repo/rules-engine/evaluators/evaluateCourse"
import type { EvaluatedCourse } from "@repo/rules-engine/types/EvaluatedCourse"

import { evaluateCourse } from "@repo/rules-engine/evaluators/evaluateCourse"
import { summarizeLicense } from "@repo/rules-engine/evaluators/summarizeLicense"
import { describe, expect, it } from "vitest"

import { maLicswRuleSet } from "./index"

const EVALUATED_AT = new Date("2026-01-01T00:00:00.000Z")

const license: EvaluatedLicense = {
  id: "license-1",
  expiresAt: new Date("2027-01-01T00:00:00.000Z"),
}

const buildCourse = (
  overrides: Partial<EvaluatedCourse> = {},
): EvaluatedCourse => ({
  approvingBody: null,
  courseId: "course-1",
  completedAt: new Date("2025-06-01T00:00:00.000Z"),
  hours: 10,
  format: "live",
  subjectCategories: ["clinical"],
  ...overrides,
})

describe("maLicswRuleSet", () => {
  it("matches the partner-confirmed MA-LICSW requirements", () => {
    expect(maLicswRuleSet).toMatchInlineSnapshot(`
      {
        "acceptedFormats": [
          "live",
          "home-study",
          "in-person",
        ],
        "approvingBodyCaps": [
          {
            "approvingBodies": [
              "APA",
              "NBCC",
              "NHA",
              "ANCC",
              "ACCME",
            ],
            "fraction": 0.25,
            "kind": "max-fraction",
          },
        ],
        "carryOverMaxHours": null,
        "categoryMinimums": [
          {
            "category": "clinical",
            "minHours": 10,
          },
          {
            "category": "ethics",
            "minHours": 3,
          },
          {
            "category": "anti-racism",
            "minHours": 2,
          },
          {
            "category": "anti-discrimination",
            "minHours": 1,
          },
          {
            "category": "domestic-sexual-violence",
            "minHours": 2,
          },
        ],
        "formatConstraints": [],
        "licenseType": "LICSW",
        "renewalCycleMonths": 24,
        "specialRequirements": [],
        "state": "MA",
        "totalHours": 30,
        "version": 2,
      }
    `)
  })

  it("requires 30 total hours over a 24-month biennial cycle", () => {
    expect(maLicswRuleSet.totalHours).toBe(30)
    expect(maLicswRuleSet.renewalCycleMonths).toBe(24)
  })

  it("requires a 10-hour clinical minimum every period", () => {
    expect(maLicswRuleSet.categoryMinimums).toContainEqual({
      category: "clinical",
      minHours: 10,
    })
  })

  it("caps approved-provider hours at 25% of the period", () => {
    expect(maLicswRuleSet.approvingBodyCaps).toContainEqual({
      kind: "max-fraction",
      approvingBodies: ["APA", "NBCC", "NHA", "ANCC", "ACCME"],
      fraction: 0.25,
    })
  })

  it("credits a qualifying MA-LICSW clinical course", () => {
    const result = evaluateCourse({
      course: buildCourse(),
      license,
      ruleSet: maLicswRuleSet,
      evaluatedAt: EVALUATED_AT,
    })

    expect(result).toEqual({
      courseId: "course-1",
      licenseId: "license-1",
      creditedHours: 10,
      creditedCategories: ["clinical"],
      ruleSetVersion: 2,
      evaluatedAt: EVALUATED_AT,
      completedAt: new Date("2025-06-01T00:00:00.000Z"),
      format: "live",
      approvingBody: null,
    })
  })

  it("isn't complete on approving-body hours over the cap", () => {
    const courses = [
      buildCourse({ hours: 10, approvingBody: "APA" }),
      buildCourse({
        hours: 20,
        subjectCategories: [
          "ethics",
          "anti-racism",
          "anti-discrimination",
          "domestic-sexual-violence",
        ],
      }),
    ]
    const credits = courses
      .map((course) =>
        evaluateCourse({
          course,
          license,
          ruleSet: maLicswRuleSet,
          evaluatedAt: EVALUATED_AT,
        }),
      )
      .filter((credit) => credit !== null)

    const summary = summarizeLicense({
      license: { ...license, issuedAt: new Date("2025-01-01T00:00:00.000Z") },
      credits,
      today: new Date("2025-07-01T00:00:00.000Z"),
      ruleSet: maLicswRuleSet,
    })

    expect(
      summary.categoryProgress.every(
        (progress) => progress.credited >= progress.required,
      ),
    ).toBe(true)
    expect(summary.totalCreditedHours).toBe(27.5)
    expect(summary.isComplete).toBe(false)
  })
})
