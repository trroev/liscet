"use client"

import Link from "next/link"
import { useState } from "react"

import { authClient } from "@repo/auth/client"
import { friendlyAuthMessage } from "@repo/auth/errors"
import { Button } from "@repo/ui/components/Button"
import { Field } from "@repo/ui/components/Field"
import { FormError } from "@repo/ui/components/FormError"
import { Input } from "@repo/ui/components/Input"
import { useForm } from "@tanstack/react-form"
import { match } from "ts-pattern"

import { newPasswordSchema } from "~/lib/new-password-schema"

const INVALID_LINK_MESSAGE = friendlyAuthMessage({ code: "INVALID_TOKEN" })

const linkClassName = "text-text-primary underline-offset-4 hover:underline"

export type ResetPasswordFormProps = {
  /** `?error=` better-auth appends when the emailed link's token is bad. */
  readonly error: string | null
  /** `?token=` better-auth appends when the emailed link's token is valid. */
  readonly token: string | null
}

const InvalidLink = () => (
  <p className="text-body text-text-secondary" role="alert">
    {INVALID_LINK_MESSAGE}{" "}
    <Link className={linkClassName} href="/forgot-password">
      Request a new link
    </Link>
  </p>
)

export const ResetPasswordForm = ({ error, token }: ResetPasswordFormProps) => {
  if (error !== null || token === null) {
    return <InvalidLink />
  }
  return <NewPasswordForm token={token} />
}

const NewPasswordForm = ({ token }: { readonly token: string }) => {
  const [serverError, setServerError] = useState<string | undefined>()
  const [isDone, setIsDone] = useState(false)
  const [isTokenRejected, setIsTokenRejected] = useState(false)

  const form = useForm({
    defaultValues: { newPassword: "", confirmPassword: "" },
    validators: { onChange: newPasswordSchema },
    onSubmit: async ({ value }) => {
      setServerError(undefined)
      const result = await authClient.resetPassword({
        newPassword: value.newPassword,
        token,
      })
      match(result)
        .with({ status: "error", code: "INVALID_TOKEN" }, () => {
          setIsTokenRejected(true)
        })
        .with({ status: "error" }, ({ friendlyMessage }) => {
          setServerError(friendlyMessage)
        })
        .with({ status: "ok" }, () => {
          setIsDone(true)
        })
        .exhaustive()
    },
  })

  if (isTokenRejected) {
    return <InvalidLink />
  }

  if (isDone) {
    return (
      <p className="text-body text-text-secondary" role="status">
        Your password is set.{" "}
        <Link className={linkClassName} href="/sign-in">
          Sign in
        </Link>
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
      <form.Field name="newPassword">
        {(field) => (
          <Field
            error={
              field.state.meta.isTouched
                ? field.state.meta.errors[0]?.message
                : undefined
            }
            label="New password"
          >
            <Input
              autoComplete="new-password"
              id="new-password"
              name={field.name}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              required
              type="password"
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>
      <form.Field name="confirmPassword">
        {(field) => (
          <Field
            error={
              field.state.meta.isTouched
                ? field.state.meta.errors[0]?.message
                : undefined
            }
            label="Confirm password"
          >
            <Input
              autoComplete="new-password"
              id="confirm-password"
              name={field.name}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              required
              type="password"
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
            {isSubmitting ? "Setting password…" : "Set password"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
