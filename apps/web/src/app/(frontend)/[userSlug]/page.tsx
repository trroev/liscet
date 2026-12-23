import type { Metadata } from "next"

import { DashboardView } from "~/features/dashboard/components/DashboardView"
import { getDashboardData } from "~/features/dashboard/lib/get-dashboard-data"
import { requireSlugOwner } from "~/lib/queries/require-slug-owner"

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { follow: false, index: false },
}

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ userSlug: string }>
}) {
  const { userSlug } = await params
  const { user, slug } = await requireSlugOwner({ userSlug })

  const now = new Date()
  const data = await getDashboardData(user.id, now)

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6 px-6 py-10">
      <header className="space-y-1">
        <h1 className="font-display text-heading-lg text-text-primary">
          Dashboard
        </h1>
        <p className="text-body-sm text-text-muted font-sans">
          Your continuing-education progress toward each license renewal.
        </p>
      </header>
      <DashboardView
        initialData={data}
        nowIso={now.toISOString()}
        userSlug={slug}
      />
    </section>
  )
}
