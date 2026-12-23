"use client"

import type { LicenseView } from "../../lib/types"

import { useState, useTransition } from "react"

import { Button } from "@repo/ui/components/Button"
import { Dialog } from "@repo/ui/components/Dialog"
import { FormError } from "@repo/ui/components/FormError"

import { formatLicenseLabel } from "~/lib/license-label"
import {
  COURSES_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
  LICENSES_QUERY_KEY,
} from "~/lib/query-keys"
import { useActionForm } from "~/lib/use-action-form"
import { removeLicense } from "../../actions/remove-license"

export type RemoveLicenseDialogProps = {
  license: LicenseView
}

export const RemoveLicenseDialog = ({
  license,
}: RemoveLicenseDialogProps): React.JSX.Element => {
  const [isOpen, setIsOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const { clearServerError, serverError, submit } = useActionForm({
    onSuccess: () => {
      setIsOpen(false)
    },
    queryKeys: [LICENSES_QUERY_KEY, DASHBOARD_QUERY_KEY, COURSES_QUERY_KEY],
  })

  const handleOpenChange = (nextIsOpen: boolean): void => {
    clearServerError()
    setIsOpen(nextIsOpen)
  }

  const handleRemove = (): void => {
    startTransition(async () => {
      await submit(() => removeLicense({ licenseId: license.id }))
    })
  }

  return (
    <Dialog.Root onOpenChange={handleOpenChange} open={isOpen}>
      <Dialog.Trigger
        render={
          <Button size="sm" variant="destructive">
            Remove
          </Button>
        }
      />
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Dialog.Title>Remove license</Dialog.Title>
          <Dialog.Description>
            Stop tracking {formatLicenseLabel(license)}? Its progress and
            reminders go with it. Your logged courses stay.
          </Dialog.Description>
          <div className="mt-4 flex flex-col gap-4">
            <FormError message={serverError} />
            <div className="flex justify-end gap-2">
              <Dialog.Close render={<Button variant="ghost">Cancel</Button>} />
              <Button
                disabled={isPending}
                onClick={handleRemove}
                variant="destructive"
              >
                {isPending ? "Removing…" : "Remove license"}
              </Button>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
