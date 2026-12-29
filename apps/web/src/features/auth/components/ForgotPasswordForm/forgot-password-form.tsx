"use client"

import { useState } from "react"

import { authClient } from "@repo/auth/client"
import { Button } from "@repo/ui/components/Button"
import { Field } from "@repo/ui/components/Field"
import { FormError } from "@repo/ui/components/FormError"
import { Input } from "@repo/ui/components/Input"
import { useForm } from "@tanstack/react-form"
import { match } from "ts-pattern"
import { z } from "zod"

const forgotPasswordSchema = z.object({
  email: z.email("Enter a valid email address."),
})

export const ForgotPasswordForm = () => {
  const [serverError, setServerError] = useState<string | undefined>()
  const [sentTo, setSentTo] = useState<string | null>(null)

  const form = useForm({
    defaultValues: { email: "" },
    validators: { onChange: forgotPasswordSchema },
    onSubmit: async ({ value }) => {
      setServerError(undefined)
      const result = await authClient.requestPasswordReset({
        email: value.email,
        redirectTo: "/reset-password",
      })
      match(result)
        .with({ status: "error" }, ({ friendlyMessage }) => {
          setServerError(friendlyMessage)
        })
        .with({ status: "ok" }, () => {
          setSentTo(value.email)
        })
        .exhaustive()
    },
  })

  if (sentTo !== null) {
    return (
      <p className="text-body text-text-secondary" role="status">
        If an account exists for {sentTo}, we sent it a link to set a new
        password. The link expires in 1 hour.
      </p>
    )
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <form.Field name="email">
        {(field) => (
          <Field
            error={
              field.state.meta.isTouched
                ? field.state.meta.errors[0]?.message
                : undefined
            }
            label="Email"
          >
            <Input
              autoComplete="email"
              id="email"
              name={field.name}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              required
              type="email"
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>
      <FormError message={serverError} />
      <form.Subscribe
        selector={(state) => ({
          canSubmit: state.canSubmit,
          isSubmitting: state.isSubmitting,
        })}
      >
        {({ canSubmit, isSubmitting }) => (
          <Button disabled={!canSubmit || isSubmitting} type="submit">
            {isSubmitting ? "Sending…" : "Email me a link"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
