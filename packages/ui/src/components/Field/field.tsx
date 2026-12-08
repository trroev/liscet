"use client"

import { Field as BaseField } from "@base-ui/react/field"
import { cn } from "@repo/ui/utils/cn"
import type { ReactNode } from "react"

export type FieldProps = Omit<
  React.ComponentProps<typeof BaseField.Root>,
  "children"
> & {
  label?: ReactNode
  hint?: ReactNode
  error?: string
  children: ReactNode
}

export const Field = ({
  className,
  label,
  hint,
  error,
  children,
  invalid,
  ...props
}: FieldProps) => (
  <BaseField.Root
    className={cn("flex flex-col gap-1.5", className)}
    invalid={invalid ?? Boolean(error)}
    {...props}
  >
    {label ? (
      // biome-ignore lint/a11y/noLabelWithoutControl: Base UI associates Field.Label with the field control through context
      <BaseField.Label className="text-body-sm text-text-primary font-sans leading-none data-disabled:cursor-not-allowed data-disabled:opacity-50">
        {label}
      </BaseField.Label>
    ) : null}
    {children}
    {hint && !error && (
      <BaseField.Description className="text-body-sm text-text-muted font-sans">
        {hint}
      </BaseField.Description>
    )}
    {error ? (
      <BaseField.Error
        className="text-body-sm text-destructive font-sans"
        match={true}
      >
        {error}
      </BaseField.Error>
    ) : null}
  </BaseField.Root>
)
