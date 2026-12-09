"use client"

import type { SubjectCategory } from "@repo/rules-engine/types/RuleSet"
import { Checkbox } from "@repo/ui/components/Checkbox"
import { useId } from "react"
import { SUBJECT_CATEGORY_OPTIONS } from "~/lib/subject-categories"

export type SubjectCategoryPickerProps = {
  readonly onChange: (value: Array<SubjectCategory>) => void
  readonly value: ReadonlyArray<SubjectCategory>
}

/**
 * Checkboxes for every subject category the rules engine recognises. The
 * selection is reported in canonical order, whatever order it was ticked in.
 */
export const SubjectCategoryPicker = ({
  onChange,
  value,
}: SubjectCategoryPickerProps): React.JSX.Element => {
  const idPrefix = useId()
  const toggle = (category: SubjectCategory, isChecked: boolean): void => {
    onChange(
      SUBJECT_CATEGORY_OPTIONS.map((option) => option.value).filter((option) =>
        option === category ? isChecked : value.includes(option)
      )
    )
  }

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {SUBJECT_CATEGORY_OPTIONS.map((option) => (
        <label
          className="text-body-sm text-text-primary flex cursor-pointer items-center gap-2 font-sans"
          key={option.value}
        >
          <Checkbox
            aria-labelledby={`${idPrefix}-${option.value}`}
            checked={value.includes(option.value)}
            onCheckedChange={(isChecked) => toggle(option.value, isChecked)}
          />
          <span id={`${idPrefix}-${option.value}`}>{option.label}</span>
        </label>
      ))}
    </div>
  )
}
