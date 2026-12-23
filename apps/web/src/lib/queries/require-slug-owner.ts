import "server-only"

import type { OnboardedViewer } from "./current-viewer"

import { notFound, redirect } from "next/navigation"

import { db } from "@repo/db/client"
import { slugTaken } from "@repo/db/practitioner"

import { requireViewer } from "./current-viewer"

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
