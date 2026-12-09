"use client"

import { Button } from "@repo/ui/components/Button"
import { Dialog } from "@repo/ui/components/Dialog"
import { useState } from "react"
import type { LicenseView } from "../../lib/types"
import { AddLicenseForm } from "./add-license-form"

export type AddLicenseDialogProps = {
  /** Licenses the Practitioner holds, left out of the picker. */
  heldLicenses: ReadonlyArray<Pick<LicenseView, "licenseType" | "state">>
}

export const AddLicenseDialog = ({
  heldLicenses,
}: AddLicenseDialogProps): React.JSX.Element => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dialog.Root onOpenChange={setIsOpen} open={isOpen}>
      <Dialog.Trigger render={<Button size="sm">Add license</Button>} />
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Dialog.Title>Add license</Dialog.Title>
          <Dialog.Description>
            Track another license. Courses you&apos;ve already logged count
            toward it where they qualify.
          </Dialog.Description>
          {isOpen ? (
            <AddLicenseForm
              heldLicenses={heldLicenses}
              onAdded={() => setIsOpen(false)}
            />
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
