import type { User } from "@repo/auth"
import type { JsonBodyType } from "msw"
import type { SetupServer } from "msw/node"

import { HttpResponse, http } from "msw"

const AUTH_BASE = "/api/auth"

export type SessionPayload = {
  user: User
  session: {
    id: string
    userId: string
    expiresAt: string
  }
}

export const authGetSessionHandler = (payload: SessionPayload | null) =>
  http.get(`${AUTH_BASE}/get-session`, () => HttpResponse.json(payload))

export const authSignInHandler = (payload: SessionPayload) =>
  http.post(`${AUTH_BASE}/sign-in/email`, () => HttpResponse.json(payload))

export type SocialSignInPayload = {
  url: string
  redirect: boolean
}

export const authSignInSocialHandler = (payload: SocialSignInPayload) =>
  http.post(`${AUTH_BASE}/sign-in/social`, () => HttpResponse.json(payload))

/**
 * Collects the JSON bodies of every request to `/api/auth/<path>` made after
 * this call. Callers own listener cleanup via `server.events.removeAllListeners()`.
 */
export const captureAuthRequestBodies = ({
  server,
  path,
}: {
  server: SetupServer
  path: string
}): Record<string, unknown>[] => {
  const bodies: Record<string, unknown>[] = []
  server.events.on("request:start", async ({ request }) => {
    if (request.url.endsWith(`${AUTH_BASE}/${path}`)) {
      const body: Record<string, unknown> = await request.clone().json()
      bodies.push(body)
    }
  })
  return bodies
}

export const authSignUpHandler = (payload: SessionPayload) =>
  http.post(`${AUTH_BASE}/sign-up/email`, () => HttpResponse.json(payload))

export const authSignOutHandler = () =>
  http.post(`${AUTH_BASE}/sign-out`, () => HttpResponse.json({ success: true }))

export const authErrorHandler = ({
  path,
  status = 401,
  body = { error: "Unauthorized" },
}: {
  path: string
  status?: number
  body?: JsonBodyType
}) =>
  http.all(`${AUTH_BASE}/${path}`, () => HttpResponse.json(body, { status }))
