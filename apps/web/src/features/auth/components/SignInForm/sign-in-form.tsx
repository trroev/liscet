"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { authClient } from "@repo/auth/client"
import { Button } from "@repo/ui/components/Button"
import { Field } from "@repo/ui/components/Field"
import { FormError } from "@repo/ui/components/FormError"
import { Input } from "@repo/ui/components/Input"
import { useForm } from "@tanstack/react-form"
import { match } from "ts-pattern"
import { z } from "zod"

import { AuthFormLayout } from "../AuthFormLayout"

const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
})

const isSafeCallbackUrl = (value: string | null): value is string =>
  value?.startsWith("/") === true && !value.startsWith("//")

export const SignInForm = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawCallback = searchParams.get("callbackUrl")
  const callbackUrl = isSafeCallbackUrl(rawCallback)
    ? rawCallback
    : "/onboarding"
  const [serverError, setServerError] = useState<string | undefined>()

  const form = useForm({
    defaultValues: { email: "", password: "" },
    validators: { onChange: signInSchema },
    onSubmit: async ({ value }) => {
      setServerError(undefined)
      const result = await authClient.signIn.email(value)
      match(result)
        .with({ status: "error" }, ({ friendlyMessage }) => {
          setServerError(friendlyMessage)
        })
        .with({ status: "ok" }, () => {
          router.push(callbackUrl)
          router.refresh()
        })
        .exhaustive()
    },
  })

  return (
    <AuthFormLayout callbackUrl={callbackUrl}>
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
        <form.Field name="password">
          {(field) => (
            <Field
              error={
                field.state.meta.isTouched
                  ? field.state.meta.errors[0]?.message
                  : undefined
              }
              label="Password"
            >
              <Input
                autoComplete="current-password"
                id="password"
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
        <Link
          className="text-body-sm text-text-secondary hover:text-text-primary self-end underline-offset-4 hover:underline"
          href="/forgot-password"
        >
          Forgot or never set a password?
        </Link>
        <FormError message={serverError} />
        <form.Subscribe
          selector={(state) => ({
            canSubmit: state.canSubmit,
            isSubmitting: state.isSubmitting,
          })}
        >
          {({ canSubmit, isSubmitting }) => (
            <Button disabled={!canSubmit || isSubmitting} type="submit">
              {isSubmitting ? "Signing in…" : "Sign in"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </AuthFormLayout>
  )
}
