import type { CourseFormat } from "@repo/rules-engine/types/RuleSet"
import { COURSE_FORMATS } from "@repo/rules-engine/types/RuleSet"

export const COURSE_FORMAT_LABELS = {
  live: "Live",
  "home-study": "Home Study",
  "in-person": "In Person",
} as const satisfies Readonly<Record<CourseFormat, string>>

export const COURSE_FORMAT_OPTIONS: ReadonlyArray<
  Readonly<{ label: string; value: CourseFormat }>
> = COURSE_FORMATS.map((value) => ({
  label: COURSE_FORMAT_LABELS[value],
  value,
}))
