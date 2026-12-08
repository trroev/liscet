import "server-only"

import { db } from "@repo/db/client"
import { slugTaken } from "@repo/db/practitioner"
import { notFound, redirect } from "next/navigation"
import type { OnboardedViewer } from "./current-viewer"
import { requireViewer } from "./current-viewer"

/**
 * Page-level guard for `/{userSlug}` screens. Requires an onboarded viewer
 * (via `requireViewer({ onboarded: true })`), then verifies the route's slug
 * belongs to them: another user's slug redirects to the viewer's own space, and
 * an unknown slug renders not-found.
 */
export const requireSlugOwner = async ({
  userSlug,
}: {
  userSlug: string
}): Promise<OnboardedViewer> => {
  const current = await requireViewer({ onboarded: true })
  if (userSlug === current.slug) {
    return current
  }
  if (await slugTaken({ db, slug: userSlug })) {
    redirect(`/${current.slug}`)
  }
  notFound()
}
