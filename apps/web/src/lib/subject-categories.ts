import type { SubjectCategory } from "@repo/rules-engine/types/RuleSet"
import { SUBJECT_CATEGORIES } from "@repo/rules-engine/types/RuleSet"

export const formatCategoryLabel = (category: string): string =>
  category
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")

export type SubjectCategoryOption = {
  readonly label: string
  readonly value: SubjectCategory
}

export const SUBJECT_CATEGORY_OPTIONS: ReadonlyArray<SubjectCategoryOption> =
  SUBJECT_CATEGORIES.map((value) => ({
    label: formatCategoryLabel(value),
    value,
  }))
