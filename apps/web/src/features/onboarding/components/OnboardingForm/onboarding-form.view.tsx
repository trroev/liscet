"use client"

import type { LicenseOptionValue } from "~/lib/license-options"
import type {
  CheckSlugAvailabilityResult,
  CompleteOnboardingData,
  CompleteOnboardingInput,
  CompleteOnboardingResult,
} from "../../lib/types"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"

import { captureException } from "@repo/logger/observability"
import { Badge } from "@repo/ui/components/Badge"
import { Button } from "@repo/ui/components/Button"
import { Field } from "@repo/ui/components/Field"
import { FormError } from "@repo/ui/components/FormError"
import { Input } from "@repo/ui/components/Input"
import { Select } from "@repo/ui/components/Select"
import { useForm, useStore } from "@tanstack/react-form"
import { match } from "ts-pattern"
import { z } from "zod"

import { GENERIC_ERROR_MESSAGE } from "~/lib/action-result"
import {
  EXPIRY_AFTER_ISSUE_ERROR,
  isExpiryAfterIssue,
  licenseFields,
} from "~/lib/license-fields"
import { LICENSE_OPTION_VALUES, LICENSE_OPTIONS } from "~/lib/license-options"
import { useActionForm } from "~/lib/use-action-form"
import { formatSlug, validateSlugFormat } from "../../lib/slug"

const TOTAL_STEPS = 3
type Step = 1 | 2 | 3

const onboardingSchema = z
  .object({
    ...licenseFields,
    slug: z
      .string()
      .refine(
        (value) => validateSlugFormat(value) === null,
        "Enter a valid URL."
      ),
  })
  .refine(isExpiryAfterIssue, EXPIRY_AFTER_ISSUE_ERROR)

type SlugStatus =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "available" }
  | { kind: "unavailable"; reason: "taken" | "reserved"; suggestion?: string }
  | { kind: "format-error" }
  | { kind: "check-failed"; message: string }

type CheckedSlug = {
  slug: string
  status: SlugStatus
}

const toSlugStatus = (result: CheckSlugAvailabilityResult): SlugStatus =>
  match<CheckSlugAvailabilityResult, SlugStatus>(result)
    .with({ status: "error" }, ({ message }) => ({
      kind: "check-failed",
      message,
    }))
    .with({ data: { available: true } }, () => ({ kind: "available" }))
    .with({ data: { reason: "format" } }, () => ({ kind: "format-error" }))
    .with({ status: "success" }, ({ data }) => ({
      kind: "unavailable",
      reason: data.reason === "reserved" ? "reserved" : "taken",
      suggestion: data.suggestion,
    }))
    .exhaustive()

const slugStatusFor = ({
  checked,
  slug,
}: {
  checked: CheckedSlug | null
  slug: string
}): SlugStatus => {
  if (slug.length === 0) {
    return { kind: "idle" }
  }
  if (validateSlugFormat(slug) !== null) {
    return { kind: "format-error" }
  }
  return checked?.slug === slug ? checked.status : { kind: "checking" }
}

type OnboardingFormValues = {
  expiresAt: string
  issuedAt: string
  licenseNumber: string
  licenseOption: LicenseOptionValue | ""
  slug: string
}

const SLUG_DEBOUNCE_MS = 400

const isLicenseOptionValue = (value: string): value is LicenseOptionValue =>
  LICENSE_OPTION_VALUES.some((option) => option === value)

export type OnboardingFormViewProps = {
  initialSlug?: string
  onCheckSlug: (slug: string) => Promise<CheckSlugAvailabilityResult>
  onNavigate: (path: string) => void
  onNoAnswer?: () => void
  onSubmit: (
    input: CompleteOnboardingInput
  ) => Promise<CompleteOnboardingResult>
}

export const OnboardingFormView = ({
  initialSlug = "",
  onCheckSlug,
  onNavigate,
  onNoAnswer,
  onSubmit,
}: OnboardingFormViewProps): React.JSX.Element => {
  const [step, setStep] = useState<Step>(1)
  const [checkedSlug, setCheckedSlug] = useState<CheckedSlug | null>(null)
  const submittedSlugRef = useRef("")

  const { clearServerError, serverError, submit } = useActionForm<
    CompleteOnboardingData,
    CompleteOnboardingResult
  >({
    onError: ({ code, suggestion }) => {
      if (
        code === "SLUG_TAKEN" ||
        code === "SLUG_RESERVED" ||
        code === "SLUG_INVALID"
      ) {
        recordSlugStatus({
          slug: submittedSlugRef.current,
          status: {
            kind: "unavailable",
            reason: code === "SLUG_RESERVED" ? "reserved" : "taken",
            suggestion,
          },
        })
        setStep(1)
        return true
      }
      return false
    },
    onNoAnswer,
    onSuccess: ({ userSlug }) => {
      onNavigate(`/${userSlug}`)
    },
  })

  const defaultValues: OnboardingFormValues = {
    expiresAt: "",
    issuedAt: "",
    licenseNumber: "",
    licenseOption: "",
    slug: formatSlug(initialSlug),
  }

  const form = useForm({
    defaultValues,
    validators: { onChange: onboardingSchema },
    onSubmit: async ({ value }) => {
      const parsed = onboardingSchema.safeParse(value)
      if (!parsed.success) {
        return
      }
      submittedSlugRef.current = parsed.data.slug
      await submit(() => onSubmit(parsed.data))
    },
  })

  const slug = useStore(form.store, (state) => state.values.slug)
  const licenseOption = useStore(
    form.store,
    (state) => state.values.licenseOption
  )
  const slugStatus = slugStatusFor({ checked: checkedSlug, slug })

  const recordSlugStatus = useCallback(
    (answer: CheckedSlug): void => {
      if (form.getFieldValue("slug") === answer.slug) {
        setCheckedSlug(answer)
      }
    },
    [form]
  )

  const checkSlug = useCallback(
    async (slugToCheck: string): Promise<void> => {
      try {
        const result = await onCheckSlug(slugToCheck)
        recordSlugStatus({ slug: slugToCheck, status: toSlugStatus(result) })
      } catch (cause) {
        captureException(cause)
        recordSlugStatus({
          slug: slugToCheck,
          status: { kind: "check-failed", message: GENERIC_ERROR_MESSAGE },
        })
      }
    },
    [onCheckSlug, recordSlugStatus]
  )

  useEffect(() => {
    if (slug.length === 0 || validateSlugFormat(slug) !== null) {
      return
    }
    const timer = setTimeout(() => {
      void checkSlug(slug)
    }, SLUG_DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [slug, checkSlug])

  const retrySlugCheck = (): void => {
    setCheckedSlug(null)
    void checkSlug(slug)
  }

  const acceptSuggestion = (suggestion: string): void => {
    form.setFieldValue("slug", formatSlug(suggestion))
  }

  const canAdvance = match(step)
    .with(1, () => slugStatus.kind === "available")
    .with(2, () => isLicenseOptionValue(licenseOption))
    .with(3, () => true)
    .exhaustive()

  const goNext = (): void => {
    if (!canAdvance) {
      return
    }
    clearServerError()
    setStep((current) =>
      match<Step, Step>(current)
        .with(1, () => 2)
        .with(2, () => 3)
        .with(3, () => 3)
        .exhaustive()
    )
  }

  const goBack = (): void => {
    clearServerError()
    setStep((current) =>
      match<Step, Step>(current)
        .with(1, () => 1)
        .with(2, () => 1)
        .with(3, () => 2)
        .exhaustive()
    )
  }

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-8 px-6 py-12">
      <header className="space-y-3">
        <StepProgress current={step} total={TOTAL_STEPS} />
        {match(step)
          .with(1, () => (
            <div className="space-y-2">
              <h1 className="font-display text-heading-md text-text-primary">
                Choose your URL
              </h1>
              <p className="text-body-sm text-text-muted font-sans">
                This becomes your account's home — every screen lives under it,
                like{" "}
                <span className="text-text-secondary">
                  liscet.com/{slug || "your-name"}
                </span>
                .
              </p>
            </div>
          ))
          .with(2, () => (
            <div className="space-y-2">
              <h1 className="font-display text-heading-md text-text-primary">
                Select your license
              </h1>
              <p className="text-body-sm text-text-muted font-sans">
                Pick the state and license type you'll be tracking CEUs for.
              </p>
            </div>
          ))
          .with(3, () => (
            <div className="space-y-2">
              <h1 className="font-display text-heading-md text-text-primary">
                License details
              </h1>
              <p className="text-body-sm text-text-muted font-sans">
                Enter your license number and its issue and expiration dates.
              </p>
            </div>
          ))
          .exhaustive()}
      </header>

      <form
        className="flex flex-col gap-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          if (step < TOTAL_STEPS) {
            goNext()
            return
          }
          void form.handleSubmit()
        }}
      >
        {step === 1 && (
          <form.Field name="slug">
            {(field) => (
              <Field
                error={
                  field.state.meta.isTouched
                    ? field.state.meta.errors[0]?.message
                    : undefined
                }
                label="Account URL"
              >
                <Input
                  autoComplete="off"
                  id="slug"
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(event) =>
                    field.handleChange(formatSlug(event.target.value))
                  }
                  placeholder="your-name"
                  required
                  type="text"
                  value={field.state.value}
                />
                <SlugStatusLine
                  onAcceptSuggestion={acceptSuggestion}
                  onRetry={retrySlugCheck}
                  status={slugStatus}
                />
              </Field>
            )}
          </form.Field>
        )}

        {step === 2 && (
          <form.Field name="licenseOption">
            {(field) => (
              <Field
                error={
                  field.state.meta.isTouched
                    ? field.state.meta.errors[0]?.message
                    : undefined
                }
                label="State + license type"
              >
                <Select
                  aria-label="State and license type"
                  id="licenseOption"
                  onValueChange={(value) => field.handleChange(value ?? "")}
                  options={LICENSE_OPTIONS}
                  placeholder="Select…"
                  value={field.state.value}
                />
              </Field>
            )}
          </form.Field>
        )}

        {step === 3 && (
          <>
            <form.Field name="licenseNumber">
              {(field) => (
                <Field
                  error={
                    field.state.meta.isTouched
                      ? field.state.meta.errors[0]?.message
                      : undefined
                  }
                  label="License number"
                >
                  <Input
                    autoComplete="off"
                    id="licenseNumber"
                    name={field.name}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                    type="text"
                    value={field.state.value}
                  />
                </Field>
              )}
            </form.Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <form.Field name="issuedAt">
                {(field) => (
                  <Field
                    error={
                      field.state.meta.isTouched
                        ? field.state.meta.errors[0]?.message
                        : undefined
                    }
                    label="Issue date"
                  >
                    <Input
                      id="issuedAt"
                      name={field.name}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      required
                      type="date"
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="expiresAt">
                {(field) => (
                  <Field
                    error={
                      field.state.meta.isTouched
                        ? field.state.meta.errors[0]?.message
                        : undefined
                    }
                    label="Expiration date"
                  >
                    <Input
                      id="expiresAt"
                      name={field.name}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      required
                      type="date"
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
            </div>
          </>
        )}

        <FormError message={serverError} />

        <div className="flex items-center gap-3">
          {step > 1 && (
            <Button onClick={goBack} type="button" variant="outline">
              Back
            </Button>
          )}
          {step < TOTAL_STEPS ? (
            <Button className="flex-1" disabled={!canAdvance} type="submit">
              Continue
            </Button>
          ) : (
            <form.Subscribe
              selector={(state) => ({
                canSubmit: state.canSubmit,
                isSubmitting: state.isSubmitting,
              })}
            >
              {({ canSubmit, isSubmitting }) => (
                <Button
                  className="flex-1"
                  disabled={!canSubmit || isSubmitting}
                  type="submit"
                >
                  {isSubmitting ? "Setting up…" : "Finish"}
                </Button>
              )}
            </form.Subscribe>
          )}
        </div>

        <p className="text-body-sm text-text-muted font-sans">
          Liscet helps you track CEUs. You are responsible for verifying
          compliance with your state board. See our{" "}
          <Link
            className="hover:text-text-primary underline"
            href="/legal/disclaimer"
          >
            disclaimer
          </Link>
          .
        </p>
      </form>
    </section>
  )
}

type StepProgressProps = {
  current: number
  total: number
}

const StepProgress = ({
  current,
  total,
}: StepProgressProps): React.JSX.Element => (
  <div className="space-y-2">
    <p className="text-body-sm text-text-muted font-sans">
      Step {current} of {total}
    </p>
    <div aria-hidden="true" className="flex gap-1.5">
      {Array.from({ length: total }, (_, index) => index + 1).map(
        (stepIndex) => (
          <span
            className={
              stepIndex <= current
                ? "bg-accent h-1 flex-1 rounded-full"
                : "bg-border h-1 flex-1 rounded-full"
            }
            key={stepIndex}
          />
        )
      )}
    </div>
  </div>
)

type SlugStatusLineProps = {
  onAcceptSuggestion: (suggestion: string) => void
  onRetry: () => void
  status: SlugStatus
}

const SlugStatusLine = ({
  onAcceptSuggestion,
  onRetry,
  status,
}: SlugStatusLineProps): React.JSX.Element | null =>
  match(status)
    .with({ kind: "idle" }, () => null)
    .with({ kind: "format-error" }, () => null)
    .with({ kind: "check-failed" }, ({ message }) => (
      <p
        aria-live="polite"
        className="text-body-sm text-destructive font-sans"
        role="alert"
      >
        {message}{" "}
        <button
          className="cursor-pointer underline"
          onClick={onRetry}
          type="button"
        >
          Check again
        </button>
      </p>
    ))
    .with({ kind: "checking" }, () => (
      <p aria-live="polite" className="text-body-sm text-text-muted font-sans">
        Checking availability…
      </p>
    ))
    .with({ kind: "available" }, () => (
      <p aria-live="polite" className="text-body-sm text-text-muted font-sans">
        Available.
      </p>
    ))
    .with({ kind: "unavailable" }, ({ reason, suggestion }) => (
      <p
        aria-live="polite"
        className="text-body-sm text-destructive font-sans"
        role="alert"
      >
        {reason === "reserved"
          ? "That slug is reserved."
          : "That slug is taken."}
        {suggestion ? (
          <>
            {" Try "}
            <button
              className="cursor-pointer"
              onClick={() => onAcceptSuggestion(suggestion)}
              type="button"
            >
              <Badge variant="muted">{suggestion}</Badge>
            </button>
            .
          </>
        ) : null}
      </p>
    ))
    .exhaustive()
