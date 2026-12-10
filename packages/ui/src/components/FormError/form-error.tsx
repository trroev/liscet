import type React from "react"

export type FormErrorProps = {
  message: string | undefined
}

export const FormError = ({
  message,
}: FormErrorProps): React.JSX.Element | null =>
  message ? (
    <p
      aria-live="polite"
      className="text-body-sm text-destructive font-sans"
      role="alert"
    >
      {message}
    </p>
  ) : null
