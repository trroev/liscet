import "server-only"

import type { User as SessionUser } from "@repo/auth"
import { db } from "@repo/db/client"
import { practitionerByBetterAuthId } from "@repo/db/practitioner"
import type { Practitioner } from "@repo/db/types/Practitioner"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"
import { auth } from "~/features/auth/auth.server"

/**
 * The resolved viewer: the authenticated better-auth identity (`session`)
 * paired with its linked Practitioner (`user`).
 *
 * `user` is nullable because a valid session can briefly outrun its
 * Practitioner row (the sync hook threw and was swallowed to Sentry, or the user was
 * unsynced/soft-deleted). Public chrome treats that as signed-in-but-degraded;
 * authed surfaces (`requireViewer`) reject it.
 */
export type Viewer = {
  readonly session: SessionUser
  readonly user: Practitioner | null
}

/** A viewer guaranteed to have a linked Practitioner. */
export type AuthedViewer = {
  readonly session: SessionUser
  readonly user: Practitioner
}

/** An `AuthedViewer` that has finished onboarding, so `slug` is set. */
export type OnboardedViewer = AuthedViewer & { readonly slug: string }

/**
 * Resolves the current viewer from request headers: the better-auth session
 * and its linked Practitioner. Returns `null` when no session is present.
 *
 * This is the single seam every authed surface crosses — layout, public
 * chrome, pages, and actions. Request-scoped via `cache`, so repeated calls
 * within one render resolve the session and lookup once.
 */
export const viewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    return null
  }
  const user = await practitionerByBetterAuthId({
    betterAuthId: session.user.id,
    db,
  })
  return { session: session.user, user }
})

type RequireViewerOptions = {
  readonly onboarded?: boolean
  readonly callbackUrl?: string
}

/**
 * Gate for authed surfaces. Redirects to `/sign-in` (optionally with a
 * `callbackUrl`) when there is no session or no linked Practitioner. With
 * `onboarded: true` it additionally redirects unfinished practitioners to
 * `/onboarding`, so callers can rely on `slug` being set.
 */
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
