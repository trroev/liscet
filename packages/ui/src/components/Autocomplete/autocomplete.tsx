"use client"

import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete"
import { Input } from "@repo/ui/components/Input"
import { cn } from "@repo/ui/utils/cn"
import { useState } from "react"

export type AutocompleteProps = Omit<
  React.ComponentProps<"input">,
  "defaultValue" | "onChange" | "value"
> & {
  suggestions: ReadonlyArray<string>
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onSuggestionSelect?: (suggestion: string) => void
}

/**
 * A free-text input that suggests matching values as the user types. Any
 * value can still be entered, and Escape never clears it. With no
 * suggestions it renders a plain `Input`.
 */
export const Autocomplete = ({
  suggestions,
  value,
  defaultValue,
  onValueChange,
  onSuggestionSelect,
  className,
  ...inputProps
}: AutocompleteProps) => {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? "")
  const [isOpen, setIsOpen] = useState(false)
  const { contains } = BaseAutocomplete.useFilter({ sensitivity: "base" })
  const query = value ?? uncontrolledValue
  const matches = suggestions.filter((suggestion) =>
    contains(suggestion, query)
  )

  if (suggestions.length === 0) {
    return (
      <Input
        className={className}
        defaultValue={defaultValue}
        onChange={(event) => onValueChange?.(event.target.value)}
        value={value}
        {...inputProps}
      />
    )
  }

  return (
    <BaseAutocomplete.Root
      filteredItems={matches}
      items={suggestions}
      onOpenChange={setIsOpen}
      onValueChange={(next, { reason }) => {
        if (reason === "escape-key") {
          return
        }
        setUncontrolledValue(next)
        onValueChange?.(next)
        if (reason === "item-press") {
          onSuggestionSelect?.(next)
        }
      }}
      open={isOpen && matches.length > 0}
      value={query}
    >
      <BaseAutocomplete.Input
        className={className}
        render={<Input />}
        {...inputProps}
      />
      <BaseAutocomplete.Portal>
        <BaseAutocomplete.Positioner
          className="z-50 outline-none"
          sideOffset={4}
        >
          <BaseAutocomplete.Popup className="border-border bg-surface max-h-(--available-height) w-(--anchor-width) overflow-y-auto rounded-md border py-1 shadow-md">
            <BaseAutocomplete.List>
              {(suggestion: string) => (
                <BaseAutocomplete.Item
                  className={cn(
                    "text-body text-text-primary flex cursor-default items-center px-3 py-2 font-sans outline-none select-none",
                    "data-highlighted:bg-background data-highlighted:text-text-primary"
                  )}
                  key={suggestion}
                  value={suggestion}
                >
                  {suggestion}
                </BaseAutocomplete.Item>
              )}
            </BaseAutocomplete.List>
          </BaseAutocomplete.Popup>
        </BaseAutocomplete.Positioner>
      </BaseAutocomplete.Portal>
    </BaseAutocomplete.Root>
  )
}
