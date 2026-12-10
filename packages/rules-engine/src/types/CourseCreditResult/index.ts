import type {
  ApprovingBody,
  CourseFormat,
  SubjectCategory,
} from "@repo/rules-engine/types/RuleSet"

export type CourseCreditResult = {
  readonly courseId: string
  readonly licenseId: string
  readonly creditedHours: number
  readonly creditedCategories: ReadonlyArray<SubjectCategory>
  readonly ruleSetVersion: number
  readonly evaluatedAt: Date
  readonly completedAt: Date
  readonly format: CourseFormat
  readonly approvingBody: ApprovingBody | null
}
