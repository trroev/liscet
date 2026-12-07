import type { Metadata } from "next"
import { SignOutButton } from "~/features/auth/components/SignOutButton"
import { AccountPane } from "~/features/settings/components/AccountPane"
import { buildInitials } from "~/lib/build-initials"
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

  return (
    <AccountPane
      avatarUrl={user.imageUrl ?? null}
      deletedAt={user.deletedAt ? new Date(user.deletedAt) : null}
      email={session.email}
      initials={buildInitials(user.displayName || user.email)}
      memberSince={new Date(session.createdAt)}
      signOutSlot={<SignOutButton />}
    />
  )
}
