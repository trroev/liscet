import type { Metadata } from "next"

import { SignOutButton } from "~/features/auth/components/SignOutButton"
import { AccountPane } from "~/features/settings/components/AccountPane"
import { buildInitials } from "~/lib/build-initials"
import { hasUserPassword } from "~/lib/queries/has-user-password"
import { requireSlugOwner } from "~/lib/queries/require-slug-owner"

export const metadata: Metadata = {
  title: "Account settings",
}

export default async function AccountSettingsPage({
  params,
}: {
  params: Promise<{ userSlug: string }>
}) {
  const { userSlug } = await params
  const { session, user } = await requireSlugOwner({ userSlug })
  const hasPassword = await hasUserPassword({ betterAuthId: user.id })

  return (
    <AccountPane
      avatarUrl={user.image ?? null}
      deletedAt={user.deletedAt}
      email={session.email}
      hasPassword={hasPassword}
      initials={buildInitials(user.name || user.email)}
      memberSince={new Date(session.createdAt)}
      signOutSlot={<SignOutButton />}
    />
  )
}
