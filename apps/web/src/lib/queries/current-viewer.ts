import "server-only"

import type { User as SessionUser } from "@repo/auth"
import type { Practitioner } from "@repo/db/types/Practitioner"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"

import { db } from "@repo/db/client"
import { practitionerById } from "@repo/db/practitioner"

import { auth } from "~/features/auth/auth.server"

/**
 * The resolved viewer: the authenticated better-auth identity (`session`)
 * paired with its Practitioner (`user`), the same `user` row read fresh.
 *
 * `user` is nullable because the row can be deleted after the session was
 * resolved. Public chrome treats that as signed-in-but-degraded; authed
 * surfaces (`requireViewer`) reject it.
 */
export type Viewer = {
  readonly session: SessionUser
  readonly user: Practitioner | null
}

export type AuthedViewer = {
  readonly session: SessionUser
  readonly user: Practitioner
}

export type OnboardedViewer = AuthedViewer & { readonly slug: string }

export const viewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    return null
  }
  const user = await practitionerById({ db, practitionerId: session.user.id })
  return { session: session.user, user }
})

type RequireViewerOptions = {
  readonly onboarded?: boolean
  readonly callbackUrl?: string
}

export function requireViewer(options: {
  readonly onboarded: true
  readonly callbackUrl?: string
}): Promise<OnboardedViewer>
export function requireViewer(options?: {
  readonly onboarded?: false
  readonly callbackUrl?: string
}): Promise<AuthedViewer>
export async function requireViewer({
  onboarded = false,
  callbackUrl,
}: RequireViewerOptions = {}): Promise<AuthedViewer | OnboardedViewer> {
  const current = await viewer()
  if (!current?.user) {
    redirect(callbackUrl ? `/sign-in?callbackUrl=${callbackUrl}` : "/sign-in")
  }
  if (!onboarded) {
    return { session: current.session, user: current.user }
  }
  const { slug } = current.user
  if (!slug) {
    redirect("/onboarding")
  }
  return { session: current.session, slug, user: current.user }
}
