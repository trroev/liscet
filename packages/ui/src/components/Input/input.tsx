"use client"

import { Input as BaseInput } from "@base-ui/react/input"
import { cn } from "@repo/ui/utils/cn"

export type InputProps = React.ComponentProps<typeof BaseInput> & {
  error?: string
}

export const Input = ({ className, error, id, ...props }: InputProps) => {
  const errorId = error && id ? `${id}-error` : undefined
  return (
    <>
      <BaseInput
        aria-describedby={errorId}
        aria-invalid={error ? "true" : undefined}
        className={cn(
          "bg-surface text-body text-text-primary flex h-10 w-full rounded-md border px-3 py-2 font-sans",
          "placeholder:text-text-muted",
          "focus-visible:ring-accent focus-visible:ring-offset-background focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error
            ? "border-destructive focus-visible:ring-destructive"
            : "border-border",
          className,
        )}
        id={id}
        {...props}
      />
      {error ? (
        <span
          className="text-body-sm text-destructive mt-1 block font-sans"
          id={errorId}
          role="alert"
        >
          {error}
        </span>
      ) : null}
    </>
  )
}
