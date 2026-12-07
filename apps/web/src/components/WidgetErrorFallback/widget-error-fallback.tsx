"use client"

import { RiErrorWarningLine } from "@remixicon/react"
import { Button } from "@repo/ui/components/Button"

type WidgetErrorFallbackProps = {
  readonly title?: string
  readonly description?: string
  readonly resetErrorBoundary: () => void
}

export const WidgetErrorFallback = ({
  title = "Something went wrong",
  description = "We hit an unexpected error loading this section. Try again in a moment.",
  resetErrorBoundary,
}: WidgetErrorFallbackProps) => (
  <div
    aria-live="polite"
    className="border-destructive/40 bg-destructive/5 flex flex-col items-start gap-3 rounded-md border p-4"
    role="alert"
  >
    <div className="flex items-start gap-2">
      <RiErrorWarningLine
        aria-hidden="true"
        className="text-destructive mt-0.5"
        size={18}
      />
      <div className="space-y-1">
        <p className="text-body text-text-primary font-sans">{title}</p>
        <p className="text-body-sm text-text-secondary font-sans">
          {description}
        </p>
      </div>
    </div>
    <Button onClick={resetErrorBoundary} size="sm" variant="outline">
      Try again
    </Button>
  </div>
)
