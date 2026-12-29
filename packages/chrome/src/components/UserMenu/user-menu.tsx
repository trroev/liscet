"use client"

import type { SignedInAuth } from "@repo/chrome/types/HeaderAuth"

import Link from "next/link"
import { useTransition } from "react"

import { Avatar } from "@repo/ui/components/Avatar"
import { Menu } from "@repo/ui/components/Menu"

export type UserMenuProps = {
  auth: SignedInAuth
}

export const UserMenu = ({ auth }: UserMenuProps) => {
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
        className="rounded-full"
      >
        <Avatar
          alt=""
          initials={auth.initials}
          size="sm"
          src={auth.avatarUrl}
        />
      </Menu.Trigger>
      <Menu.Content align="end" sideOffset={8}>
        <Menu.LinkItem closeOnClick render={<Link href="/profile" />}>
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
