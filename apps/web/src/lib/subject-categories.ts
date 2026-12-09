import type { SubjectCategory } from "@repo/rules-engine/types/RuleSet"
import { SUBJECT_CATEGORIES } from "@repo/rules-engine/types/RuleSet"

/** Title-cases a kebab-case subject category key for display. */
export const formatCategoryLabel = (category: string): string =>
  category
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")

export type SubjectCategoryOption = {
  readonly label: string
  readonly value: SubjectCategory
}

/** Every subject category the rules engine recognises, in its canonical order. */
export const SUBJECT_CATEGORY_OPTIONS: ReadonlyArray<SubjectCategoryOption> =
  SUBJECT_CATEGORIES.map((value) => ({
    label: formatCategoryLabel(value),
    value,
  }))
