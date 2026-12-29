"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@repo/ui/components/Button"
import { Dialog } from "@repo/ui/components/Dialog"

import { SetPasswordForm } from "./set-password-form"

export const SetPasswordDialog = () => {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)

  const handleSet = (): void => {
    setIsOpen(false)
    router.refresh()
  }

  return (
    <Dialog.Root onOpenChange={setIsOpen} open={isOpen}>
      <Dialog.Trigger
        render={<Button variant="outline">Set password</Button>}
      />
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Dialog.Title>Set password</Dialog.Title>
          <Dialog.Description>
            Add a password so you can also sign in with your email. You&apos;ll
            still be able to continue with Google.
          </Dialog.Description>
          {isOpen ? (
            <SetPasswordForm
              onNoAnswer={() => {
                router.refresh()
              }}
              onSet={handleSet}
            />
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
