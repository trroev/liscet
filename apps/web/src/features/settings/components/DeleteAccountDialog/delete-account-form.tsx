"use client"

import { Button } from "@repo/ui/components/Button"
import { Dialog } from "@repo/ui/components/Dialog"
import { Field } from "@repo/ui/components/Field"
import { FormError } from "@repo/ui/components/FormError"
import { Input } from "@repo/ui/components/Input"
import { toast } from "@repo/ui/components/Toast"
import { useForm } from "@tanstack/react-form"
import { z } from "zod"
import { useActionForm } from "~/lib/use-action-form"
import type { DeleteAccountData } from "../../actions/delete-account"
import { deleteAccount } from "../../actions/delete-account"

const passwordSchema = z.object({
  confirmation: z.string().min(1, "Password is required."),
})

const emailSchema = z.object({
  confirmation: z.string().trim().min(1, "Email is required."),
})

export type DeleteAccountFormProps = {
  email: string
  hasPassword: boolean
  onDeleted: VoidFunction
}

/**
 * Confirms deletion with the Practitioner's password, or, for one without a
 * password (a Google sign-up), by typing their account email.
 */
export const DeleteAccountForm = ({
  email,
  hasPassword,
  onDeleted,
}: DeleteAccountFormProps) => {
  const { serverError, submit } = useActionForm<DeleteAccountData>({
    onSuccess: () => {
      onDeleted()
      toast.success("Account scheduled for deletion", {
        description: "You can cancel from the banner until it's permanent.",
      })
    },
  })

  const form = useForm({
    defaultValues: { confirmation: "" },
    validators: { onChange: hasPassword ? passwordSchema : emailSchema },
    onSubmit: async ({ value }) => {
      await submit(() =>
        deleteAccount(
          hasPassword
            ? { password: value.confirmation }
            : { confirmEmail: value.confirmation }
        )
      )
    },
  })

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        form.handleSubmit()
      }}
    >
      <form.Field name="confirmation">
        {(field) => (
          <Field
            error={
              field.state.meta.isTouched
                ? field.state.meta.errors[0]?.message
                : undefined
            }
            label={hasPassword ? "Password" : `Type ${email} to confirm`}
          >
            <Input
              autoComplete={hasPassword ? "current-password" : "off"}
              id="delete-account-confirmation"
              name={field.name}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              required
              type={hasPassword ? "password" : "email"}
              value={field.state.value}
            />
          </Field>
        )}
      </form.Field>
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
            <Button
              disabled={!canSubmit || isSubmitting}
              type="submit"
              variant="destructive"
            >
              {isSubmitting ? "Deleting…" : "Delete account"}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  )
}
