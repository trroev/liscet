import type { CourseCreditResult } from "@repo/rules-engine/types/CourseCreditResult"
import type {
  ApprovingBodyCapProgress,
  CategoryProgress,
  FormatConstraintProgress,
  ProgressSummary,
} from "@repo/rules-engine/types/ProgressSummary"
import type {
  CourseFormat,
  RuleSet,
  SubjectCategory,
} from "@repo/rules-engine/types/RuleSet"
import { currentRecurrenceWindowStart } from "@repo/rules-engine/utils/currentRecurrenceWindowStart"
import { evaluateConstraint } from "@repo/rules-engine/utils/evaluateConstraint"
import { hoursWithinCaps } from "@repo/rules-engine/utils/hoursWithinCaps"
import { isRequirementEffective } from "@repo/rules-engine/utils/isRequirementEffective"

export type SummarizedLicense = {
  readonly id: string
  readonly issuedAt: Date
  readonly expiresAt: Date
  readonly reactivationDate?: Date | null
}

type SummarizeLicenseArgs = {
  readonly license: SummarizedLicense
  readonly credits: Array<CourseCreditResult>
  readonly today: Date
  readonly ruleSet: RuleSet
}

/**
 * Aggregate a license's persisted course credits into the live
 * `ProgressSummary` shown on the dashboard. Pure and synchronous — no I/O — and
 * computed on every read rather than persisted.
 *
 * A credit contributes its full `creditedHours` to every category it credits,
 * so one course can advance several category minimums at once; it counts once
 * toward `totalCreditedHours`, and only up to each max cap. `renewsAt` is the
 * license's `expiresAt`, the end of the Renewal Cycle that `evaluateCourse`
 * credits against, never wall-clock time.
 *
 * Special requirements are gated on the license's renewal/reactivation date:
 * the license's `reactivationDate` when present, otherwise `issuedAt` (the date
 * the licensee entered or re-entered active practice). Only requirements
 * effective as of that date appear in `specialRequirementProgress` and bear on
 * `isComplete`; a requirement whose `effectiveFrom` is later is ignored.
 *
 * A recurring special requirement's credit is windowed to its current
 * recurrence period (anchored at the same renewal/reactivation date, selected
 * by `today`): credits earned in a prior window do not count toward the current
 * obligation. The recurrence window is independent of the renewal cycle — they
 * are separate mechanisms (CT-LICSW's 72-month veterans requirement spans six
 * 12-month renewals). One-time requirements, `categoryProgress`, and
 * `totalCreditedHours` are not windowed; per-cycle windowing of categories and
 * the total is a separate concern, deliberately out of scope here.
 */
export function summarizeLicense({
  license,
  credits,
  today,
  ruleSet,
}: SummarizeLicenseArgs): ProgressSummary {
  const creditedHoursIn = (
    category: SubjectCategory,
    since: Date | null = null
  ): number =>
    credits
      .filter(
        (credit) =>
          credit.creditedCategories.includes(category) &&
          (since === null || credit.completedAt >= since)
      )
      .reduce((sum, credit) => sum + credit.creditedHours, 0)

  const categoryProgress: ReadonlyArray<CategoryProgress> =
    ruleSet.categoryMinimums.map((minimum) => ({
      category: minimum.category,
      credited: creditedHoursIn(minimum.category),
      required: minimum.minHours,
    }))

  const gatedAt = license.reactivationDate ?? license.issuedAt
  const specialRequirementProgress: ReadonlyArray<CategoryProgress> =
    ruleSet.specialRequirements
      .filter((requirement) =>
        isRequirementEffective({ requirement, asOf: gatedAt })
      )
      .map((requirement) => ({
        category: requirement.category,
        credited: creditedHoursIn(
          requirement.category,
          currentRecurrenceWindowStart({
            recurrence: requirement.recurrence,
            anchor: gatedAt,
            asOf: today,
          })
        ),
        required: requirement.minHours,
      }))

  const creditedHoursForFormats = (
    formats: ReadonlyArray<CourseFormat>
  ): number =>
    credits
      .filter((credit) => formats.includes(credit.format))
      .reduce((sum, credit) => sum + credit.creditedHours, 0)

  const formatConstraintProgress: ReadonlyArray<FormatConstraintProgress> =
    ruleSet.formatConstraints.map((constraint) => ({
      formats: constraint.formats,
      ...evaluateConstraint({
        kind: constraint.kind,
        creditedHours: creditedHoursForFormats(constraint.formats),
        limitHours:
          constraint.kind === "max-fraction"
            ? constraint.fraction * ruleSet.totalHours
            : constraint.hours,
      }),
    }))

  const approvingBodyCapProgress: ReadonlyArray<ApprovingBodyCapProgress> =
    ruleSet.approvingBodyCaps.map((cap) => ({
      approvingBodies: cap.approvingBodies,
      ...evaluateConstraint({
        kind: cap.kind,
        creditedHours: credits
          .filter(
            (credit) =>
              credit.approvingBody !== null &&
              cap.approvingBodies.includes(credit.approvingBody)
          )
          .reduce((sum, credit) => sum + credit.creditedHours, 0),
        limitHours:
          cap.kind === "max-fraction"
            ? cap.fraction * ruleSet.totalHours
            : cap.hours,
      }),
    }))

  const totalCreditedHours = hoursWithinCaps({
    credits,
    caps: [
      ...formatConstraintProgress
        .filter((progress) => progress.kind !== "min-hours")
        .map(({ formats, limitHours }) => ({
          limitHours,
          covers: (credit: CourseCreditResult) =>
            formats.includes(credit.format),
        })),
      ...approvingBodyCapProgress.map(({ approvingBodies, limitHours }) => ({
        limitHours,
        covers: (credit: CourseCreditResult) =>
          credit.approvingBody !== null &&
          approvingBodies.includes(credit.approvingBody),
      })),
    ],
  })

  const meetsMinimum = (progress: CategoryProgress): boolean =>
    progress.credited >= progress.required

  const formatMinimumsMet = formatConstraintProgress.every(
    (progress) => progress.kind !== "min-hours" || progress.satisfied
  )

  const isComplete =
    totalCreditedHours >= ruleSet.totalHours &&
    categoryProgress.every(meetsMinimum) &&
    specialRequirementProgress.every(meetsMinimum) &&
    formatMinimumsMet

  return {
    totalCreditedHours,
    requiredHours: ruleSet.totalHours,
    categoryProgress,
    specialRequirementProgress,
    formatConstraintProgress,
    approvingBodyCapProgress,
    isComplete,
    renewsAt: license.expiresAt,
  }
}
