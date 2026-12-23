"use client"

import type { LicenseOptionValue } from "~/lib/license-options"
import type { LicenseView } from "../../lib/types"

import { Button } from "@repo/ui/components/Button"
import { Dialog } from "@repo/ui/components/Dialog"
import { Field } from "@repo/ui/components/Field"
import { FormError } from "@repo/ui/components/FormError"
import { Input } from "@repo/ui/components/Input"
import { Select } from "@repo/ui/components/Select"
import { useForm } from "@tanstack/react-form"
import { z } from "zod"

import {
  EXPIRY_AFTER_ISSUE_ERROR,
  isExpiryAfterIssue,
  licenseFields,
} from "~/lib/license-fields"
import { LICENSE_OPTIONS } from "~/lib/license-options"
import {
  COURSES_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
  LICENSES_QUERY_KEY,
} from "~/lib/query-keys"
import { useActionForm } from "~/lib/use-action-form"
import { addLicense } from "../../actions/add-license"

const addLicenseSchema = z
  .object(licenseFields)
  .refine(isExpiryAfterIssue, EXPIRY_AFTER_ISSUE_ERROR)

export type AddLicenseFormProps = {
  heldLicenses: readonly Pick<LicenseView, "licenseType" | "state">[]
  onAdded: () => void
}

export const AddLicenseForm = ({
  heldLicenses,
  onAdded,
}: AddLicenseFormProps): React.JSX.Element => {
  const options = LICENSE_OPTIONS.filter(
    (option) =>
      !heldLicenses.some(
        (held) =>
          held.state === option.state &&
          held.licenseType === option.licenseType,
      ),
  )

  const { serverError, submit } = useActionForm<LicenseView>({
    onSuccess: () => {
      onAdded()
    },
    queryKeys: [LICENSES_QUERY_KEY, DASHBOARD_QUERY_KEY, COURSES_QUERY_KEY],
  })

  const form = useForm({
    defaultValues: {
      expiresAt: "",
      issuedAt: "",
      licenseNumber: "",
      licenseOption: "" as LicenseOptionValue | "",
    },
    validators: { onChange: addLicenseSchema },
    onSubmit: async ({ value }) => {
      await submit(() =>
        addLicense({
          expiresAt: value.expiresAt,
          issuedAt: value.issuedAt,
          licenseNumber: value.licenseNumber,
          licenseOption: value.licenseOption as LicenseOptionValue,
        }),
      )
    },
  })

  return (
    <form
      className="mt-4 flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        form.handleSubmit()
      }}
    >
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
              id="add-license-option"
              onValueChange={(value) =>
                field.handleChange(value as LicenseOptionValue)
              }
              options={options}
              placeholder="Select…"
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>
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
              id="add-license-number"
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
                id="add-license-issued-at"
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
                id="add-license-expires-at"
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
      </div>
      <FormError message={serverError} />
      <div className="flex justify-end gap-2">
        <Dialog.Close render={<Button variant="ghost">Cancel</Button>} />
        <form.Subscribe
          selector={(state) => ({
            canSubmit: state.canSubmit,
            isSubmitting: state.isSubmitting,
          })}
        >
          {({ canSubmit, isSubmitting }) => (
            <Button disabled={!canSubmit || isSubmitting} type="submit">
              {isSubmitting ? "Adding…" : "Add license"}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  )
}
