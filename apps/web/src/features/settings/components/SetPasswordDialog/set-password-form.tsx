"use client"

import { Button } from "@repo/ui/components/Button"
import { Dialog } from "@repo/ui/components/Dialog"
import { Field } from "@repo/ui/components/Field"
import { FormError } from "@repo/ui/components/FormError"
import { Input } from "@repo/ui/components/Input"
import { toast } from "@repo/ui/components/Toast"
import { useForm } from "@tanstack/react-form"

import { newPasswordSchema } from "~/lib/new-password-schema"
import { useActionForm } from "~/lib/use-action-form"
import { setPassword } from "../../actions/set-password"

export type SetPasswordFormProps = {
  onNoAnswer: VoidFunction
  onSet: VoidFunction
}

export const SetPasswordForm = ({
  onNoAnswer,
  onSet,
}: SetPasswordFormProps) => {
  const { serverError, submit } = useActionForm({
    onNoAnswer,
    onSuccess: () => {
      onSet()
      toast.success("Password set", {
        description: "You can now sign in with your email and password.",
      })
    },
  })

  const form = useForm({
    defaultValues: { newPassword: "", confirmPassword: "" },
    validators: { onChange: newPasswordSchema },
    onSubmit: async ({ value }) => {
      await submit(() => setPassword({ newPassword: value.newPassword }))
    },
  })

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
              id="set-password-new"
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
              id="set-password-confirm"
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
              {isSubmitting ? "Setting password…" : "Set password"}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  )
}
