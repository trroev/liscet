"use client"

import type { CourseSuggestions } from "@repo/db/types/CourseSuggestions"
import type {
  ApprovingBody,
  CourseFormat,
} from "@repo/rules-engine/types/RuleSet"
import { APPROVING_BODIES } from "@repo/rules-engine/types/RuleSet"
import { Autocomplete } from "@repo/ui/components/Autocomplete"
import { Button } from "@repo/ui/components/Button"
import { Checkbox } from "@repo/ui/components/Checkbox"
import { Field } from "@repo/ui/components/Field"
import { FormError } from "@repo/ui/components/FormError"
import { Input } from "@repo/ui/components/Input"
import { Select } from "@repo/ui/components/Select"
import { useForm } from "@tanstack/react-form"
import { useId, useState } from "react"
import { COURSE_FORMAT_OPTIONS } from "~/lib/course-format"
import { COURSES_QUERY_KEY, DASHBOARD_QUERY_KEY } from "~/lib/query-keys"
import { useActionForm } from "~/lib/use-action-form"
import { CERTIFICATE_MIME_TYPES } from "../../lib/certificate-upload"
import { logCourseSchema } from "../../lib/schema"
import type {
  CourseFormValues,
  EditCourseInput,
  LogCourseData,
  LogCourseResult,
} from "../../lib/types"
import { SubjectCategoryPicker } from "../SubjectCategoryPicker"

const fieldError = (meta: {
  isTouched: boolean
  errors: ReadonlyArray<{ message?: string } | undefined>
}): string | undefined => (meta.isTouched ? meta.errors[0]?.message : undefined)

const NO_APPROVING_BODY_LABEL = "None or not sure"

const APPROVING_BODY_OPTIONS: ReadonlyArray<
  Readonly<{ label: string; value: ApprovingBody | "" }>
> = [
  { label: NO_APPROVING_BODY_LABEL, value: "" },
  ...APPROVING_BODIES.map((value) => ({ label: value, value })),
]

const EMPTY_VALUES: CourseFormValues = {
  approvingBody: "",
  completedAt: "",
  format: "",
  hours: "",
  provider: "",
  subjectCategories: [],
  title: "",
}

export type CourseFormViewProps = {
  hasCertificate?: boolean
  initialValues?: CourseFormValues
  onSubmit: (input: EditCourseInput) => Promise<LogCourseResult>
  onSuccess: () => void
  submitLabel: string
  suggestions: CourseSuggestions
}

export const CourseFormView = ({
  hasCertificate = false,
  initialValues = EMPTY_VALUES,
  onSubmit,
  onSuccess,
  submitLabel,
  suggestions,
}: CourseFormViewProps): React.JSX.Element => {
  const removeCertificateId = useId()
  const [certificate, setCertificate] = useState<File | null>(null)
  const [removeCertificate, setRemoveCertificate] = useState(false)
  const { serverError, submit } = useActionForm<LogCourseData>({
    onSuccess,
    queryKeys: [COURSES_QUERY_KEY, DASHBOARD_QUERY_KEY],
  })

  const form = useForm({
    defaultValues: initialValues,
    validators: { onChange: logCourseSchema },
    onSubmit: async ({ value }) => {
      const parsed = logCourseSchema.safeParse(value)
      if (!parsed.success) {
        return
      }
      await submit(() =>
        onSubmit({ ...parsed.data, certificate, removeCertificate })
      )
    },
  })

  const titleSuggestions = suggestions.titles.map(({ title }) => title)

  const fillProviderFromTitle = (title: string): void => {
    const pastProvider = suggestions.titles.find(
      (suggestion) => suggestion.title === title
    )?.provider
    if (pastProvider && form.getFieldValue("provider").trim() === "") {
      form.setFieldValue("provider", pastProvider)
    }
  }

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        form.handleSubmit()
      }}
    >
      <form.Field name="title">
        {(field) => (
          <Field error={fieldError(field.state.meta)} label="Course title">
            <Autocomplete
              autoComplete="off"
              id="title"
              name={field.name}
              onBlur={field.handleBlur}
              onSuggestionSelect={fillProviderFromTitle}
              onValueChange={field.handleChange}
              required
              suggestions={titleSuggestions}
              type="text"
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>

      <form.Field name="provider">
        {(field) => (
          <Field
            error={fieldError(field.state.meta)}
            label="Provider (optional)"
          >
            <Autocomplete
              autoComplete="off"
              id="provider"
              name={field.name}
              onBlur={field.handleBlur}
              onValueChange={field.handleChange}
              suggestions={suggestions.providers}
              type="text"
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>

      <form.Field name="approvingBody">
        {(field) => (
          <Field
            error={fieldError(field.state.meta)}
            hint="The organization that approved the course for continuing education, if your certificate names one of these. Some states limit how many of these hours count."
            label="Approving body (optional)"
          >
            <Select
              aria-label="Approving body (optional)"
              id="approvingBody"
              onValueChange={(value) =>
                field.handleChange(value as ApprovingBody | "")
              }
              options={APPROVING_BODY_OPTIONS}
              placeholder={NO_APPROVING_BODY_LABEL}
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <form.Field name="completedAt">
          {(field) => (
            <Field error={fieldError(field.state.meta)} label="Completion date">
              <Input
                id="completedAt"
                name={field.name}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                required
                type="date"
                value={field.state.value}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="hours">
          {(field) => (
            <Field error={fieldError(field.state.meta)} label="Credit hours">
              <Input
                id="hours"
                min={0.25}
                name={field.name}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                required
                step={0.25}
                type="number"
                value={field.state.value}
              />
            </Field>
          )}
        </form.Field>
      </div>

      <form.Field name="format">
        {(field) => (
          <Field error={fieldError(field.state.meta)} label="Format">
            <Select
              aria-label="Format"
              id="format"
              onValueChange={(value) =>
                field.handleChange(value as CourseFormat)
              }
              options={COURSE_FORMAT_OPTIONS}
              placeholder="Select…"
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>

      <form.Field name="subjectCategories">
        {(field) => (
          <Field
            error={fieldError(field.state.meta)}
            hint="Every course counts toward your total hours, up to any limits your state sets. Tick the topics it covers to also count it toward those requirements."
            label="Subject categories (optional)"
          >
            <SubjectCategoryPicker
              onChange={field.handleChange}
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>

      {hasCertificate ? (
        <label className="flex w-fit cursor-pointer items-center gap-2">
          <Checkbox
            aria-labelledby={removeCertificateId}
            checked={removeCertificate && certificate === null}
            disabled={certificate !== null}
            onCheckedChange={setRemoveCertificate}
          />
          <span
            className="text-body-sm text-text-primary font-sans"
            id={removeCertificateId}
          >
            Remove certificate
          </span>
        </label>
      ) : null}

      <Field
        hint={
          hasCertificate
            ? "A certificate is attached. Choose a file to replace it: PDF or image, up to 10 MB."
            : "PDF or image, up to 10 MB."
        }
        label={
          hasCertificate
            ? "Replace certificate (optional)"
            : "Certificate (optional)"
        }
      >
        <input
          accept={CERTIFICATE_MIME_TYPES.join(",")}
          className="text-body-sm text-text-secondary file:border-border file:bg-surface file:text-body-sm file:text-text-primary hover:file:bg-background block w-full font-sans file:mr-3 file:cursor-pointer file:rounded-md file:border file:px-3 file:py-2 file:font-sans"
          id="certificate"
          onChange={(event) => setCertificate(event.target.files?.[0] ?? null)}
          type="file"
        />
      </Field>

      <FormError message={serverError} />

      <form.Subscribe
        selector={(state) => ({
          canSubmit: state.canSubmit,
          isSubmitting: state.isSubmitting,
        })}
      >
        {({ canSubmit, isSubmitting }) => {
          const label = isSubmitting ? "Saving…" : submitLabel
          return (
            <Button disabled={!canSubmit || isSubmitting} type="submit">
              {label}
            </Button>
          )
        }}
      </form.Subscribe>
    </form>
  )
}
