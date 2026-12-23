import type {
  ApprovingBody,
  CourseFormat,
} from "@repo/rules-engine/types/RuleSet"

export type EvaluatedCourse = {
  readonly courseId: string
  readonly completedAt: Date
  readonly hours: number
  readonly format: CourseFormat
  readonly subjectCategories: readonly string[]
  readonly approvingBody: ApprovingBody | null
}
