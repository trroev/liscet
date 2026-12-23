import "server-only"

import { headers } from "next/headers"

import { auth } from "~/features/auth/auth.server"

/**
 * When the current session was created, i.e. when the viewer last signed in,
 * or `null` without a session. Refreshing a session does not move it.
 */
export const sessionSignedInAt = async (): Promise<Date | null> => {
  const result = await auth.api.getSession({ headers: await headers() })
  return result ? new Date(result.session.createdAt) : null
}
