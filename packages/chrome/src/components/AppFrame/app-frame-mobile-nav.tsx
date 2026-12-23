"use client"

import type { SignedInAuth } from "@repo/chrome/types/HeaderAuth"
import type { AppFrameNavItem } from "./app-frame-nav"

import Link from "next/link"
import { useState } from "react"

import { RiCloseLine, RiMenuLine } from "@remixicon/react"
import { Dialog } from "@repo/ui/components/Dialog"
import { cn } from "@repo/ui/utils/cn"

import { AppFrameNav } from "./app-frame-nav"
import { AppFrameUserMenu } from "./app-frame-user-menu"

export type AppFrameMobileNavProps = {
  auth: SignedInAuth
  homeHref: string
  navItems: readonly AppFrameNavItem[]
  profileHref: string
}

const iconButtonClass = cn(
  "text-text-secondary inline-flex size-9 items-center justify-center rounded-md",
  "hover:bg-surface hover:text-text-primary",
  "focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-2",
)

export const AppFrameMobileNav = ({
  auth,
  homeHref,
  navItems,
  profileHref,
}: AppFrameMobileNavProps) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dialog.Root onOpenChange={setIsOpen} open={isOpen}>
      <Dialog.Trigger
        aria-label="Open navigation menu"
        className={cn(iconButtonClass, "md:hidden")}
      >
        <RiMenuLine aria-hidden size={20} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="md:hidden" />
        <Dialog.Popup
          className={cn(
            "fixed top-0 left-0 z-50 flex h-dvh w-72 max-w-[85vw] flex-col",
            "border-border bg-surface translate-x-0 translate-y-0 rounded-none border-0 border-r p-0 md:hidden",
            "data-[ending-style]:-translate-x-full data-[starting-style]:-translate-x-full",
            "data-[ending-style]:opacity-100 data-[starting-style]:opacity-100",
            "data-[ending-style]:scale-100 data-[starting-style]:scale-100",
            "transition-transform duration-200",
          )}
        >
          <Dialog.Title className="sr-only">Navigation</Dialog.Title>
          <div className="flex h-12 shrink-0 items-center justify-between pr-2 pl-4">
            <Link
              className="font-display text-body text-text-primary font-semibold"
              href={homeHref}
              onClick={() => setIsOpen(false)}
            >
              Liscet
            </Link>
            <Dialog.Close
              aria-label="Close navigation menu"
              className={iconButtonClass}
            >
              <RiCloseLine aria-hidden size={20} />
            </Dialog.Close>
          </div>
          <AppFrameNav
            className="flex-1 overflow-y-auto p-2"
            navItems={navItems}
            onNavigate={() => setIsOpen(false)}
          />
          <div className="border-border shrink-0 border-t p-2">
            <AppFrameUserMenu auth={auth} profileHref={profileHref} />
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
