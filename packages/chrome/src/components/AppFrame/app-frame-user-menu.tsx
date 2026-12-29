"use client"

import type { SignedInAuth } from "@repo/chrome/types/HeaderAuth"

import Link from "next/link"
import { useTransition } from "react"

import { Avatar } from "@repo/ui/components/Avatar"
import { Menu } from "@repo/ui/components/Menu"

export type AppFrameUserMenuProps = {
  auth: SignedInAuth
  profileHref: string
}

export const AppFrameUserMenu = ({
  auth,
  profileHref,
}: AppFrameUserMenuProps) => {
  const [isPending, startTransition] = useTransition()

  const handleSignOut = (): void => {
    startTransition(async () => {
      await auth.onSignOut()
    })
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Account menu for ${auth.displayName}`}
        className={
          "hover:bg-surface-raised/60 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left"
        }
      >
        <Avatar
          alt=""
          initials={auth.initials}
          size="sm"
          src={auth.avatarUrl}
        />
        <span className="text-body-sm text-text-primary truncate">
          {auth.displayName}
        </span>
      </Menu.Trigger>
      <Menu.Content align="start" sideOffset={8}>
        <Menu.LinkItem closeOnClick render={<Link href={profileHref} />}>
          Profile
        </Menu.LinkItem>
        <Menu.Separator />
        <Menu.Item
          disabled={isPending}
          onClick={handleSignOut}
          variant="destructive"
        >
          Sign out
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  )
}
