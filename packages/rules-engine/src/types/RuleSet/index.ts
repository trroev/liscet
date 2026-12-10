export type RuleSetState = "CA" | "MA" | "MI" | "CT"

export type RuleSetLicenseType = "LCSW" | "LICSW" | "LMSW-C"

export type CourseFormat = "live" | "home-study" | "in-person"

export type SubjectCategory =
  | "general"
  | "law-and-ethics"
  | "ethics"
  | "clinical"
  | "cultural-competency"
  | "suicide-risk"
  | "telehealth"
  | "human-trafficking"
  | "pain-symptom-management"
  | "anti-racism"
  | "anti-discrimination"
  | "domestic-sexual-violence"
  | "veterans-mental-health"

export const SUBJECT_CATEGORIES = [
  "general",
  "law-and-ethics",
  "ethics",
  "clinical",
  "cultural-competency",
  "suicide-risk",
  "telehealth",
  "human-trafficking",
  "pain-symptom-management",
  "anti-racism",
  "anti-discrimination",
  "domestic-sexual-violence",
  "veterans-mental-health",
] as const satisfies ReadonlyArray<SubjectCategory>

export type CategoryMinimum = {
  readonly category: SubjectCategory
  readonly minHours: number
}

export type FormatConstraint =
  | {
      readonly kind: "min-hours"
      readonly formats: ReadonlyArray<CourseFormat>
      readonly hours: number
    }
  | {
      readonly kind: "max-hours"
      readonly formats: ReadonlyArray<CourseFormat>
      readonly hours: number
    }
  | {
      readonly kind: "max-fraction"
      readonly formats: ReadonlyArray<CourseFormat>
      readonly fraction: number
    }

export type ApprovingBody = "APA" | "NBCC" | "NHA" | "ANCC" | "ACCME"

export const APPROVING_BODIES = [
  "APA",
  "NBCC",
  "NHA",
  "ANCC",
  "ACCME",
] as const satisfies ReadonlyArray<ApprovingBody>

/**
 * Caps keyed to a course's *approving body* (accrediting organization) rather
 * than its delivery `CourseFormat` — an orthogonal dimension to
 * `FormatConstraint`. Only cap kinds are modeled; an approving-body-keyed minimum is
 * not a recognized regulatory shape.
 */
export type ApprovingBodyCap =
  | {
      readonly kind: "max-hours"
      readonly approvingBodies: ReadonlyArray<ApprovingBody>
      readonly hours: number
    }
  | {
      readonly kind: "max-fraction"
      readonly approvingBodies: ReadonlyArray<ApprovingBody>
      readonly fraction: number
    }

export type Recurrence = "one-time" | { readonly everyMonths: number }

export type SpecialRequirement = {
  readonly category: SubjectCategory
  readonly minHours: number
  readonly recurrence: Recurrence
  /**
   * ISO 8601 date (YYYY-MM-DD) the requirement first applies. Gated on the
   * license's renewal/reactivation date — a requirement is owed only when that
   * date is on or after `effectiveFrom`. Omit for an always-effective requirement.
   */
  readonly effectiveFrom?: string
}

export type RuleSet = {
  readonly state: RuleSetState
  readonly licenseType: RuleSetLicenseType
  readonly version: number
  readonly renewalCycleMonths: number
  readonly totalHours: number
  readonly acceptedFormats: ReadonlyArray<CourseFormat>
  readonly categoryMinimums: ReadonlyArray<CategoryMinimum>
  readonly formatConstraints: ReadonlyArray<FormatConstraint>
  readonly approvingBodyCaps: ReadonlyArray<ApprovingBodyCap>
  readonly specialRequirements: ReadonlyArray<SpecialRequirement>
  /** `null` = no carry-over allowed. */
  readonly carryOverMaxHours: number | null
}
