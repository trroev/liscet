import type { User } from "@repo/auth"
import type { JsonBodyType } from "msw"
import { HttpResponse, http } from "msw"
import type { SetupServer } from "msw/node"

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
}): Array<Record<string, unknown>> => {
  const bodies: Array<Record<string, unknown>> = []
  server.events.on("request:start", async ({ request }) => {
    if (request.url.endsWith(`${AUTH_BASE}/${path}`)) {
      bodies.push((await request.clone().json()) as Record<string, unknown>)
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

type PayloadDoc = { id: string }

type PayloadListPage<TDoc extends PayloadDoc> = {
  docs: Array<TDoc>
  totalDocs: number
  totalPages: number
  page: number
  pagingCounter: number
  hasPrevPage: boolean
  hasNextPage: boolean
  prevPage: number | null
  nextPage: number | null
  limit: number
}

export const payloadListHandler = <TDoc extends PayloadDoc>({
  collection,
  docs,
}: {
  collection: string
  docs: ReadonlyArray<TDoc>
}) =>
  http.get(`/api/${collection}`, () => {
    const body: PayloadListPage<TDoc> = {
      docs: [...docs],
      totalDocs: docs.length,
      totalPages: 1,
      page: 1,
      pagingCounter: 1,
      hasPrevPage: false,
      hasNextPage: false,
      prevPage: null,
      nextPage: null,
      limit: docs.length,
    }
    return HttpResponse.json(body as unknown as JsonBodyType)
  })

export const payloadFindHandler = <TDoc extends PayloadDoc>({
  collection,
  docs,
}: {
  collection: string
  docs: ReadonlyArray<TDoc>
}) =>
  http.get(`/api/${collection}/:id`, ({ params }) => {
    const doc = docs.find((d) => d.id === params.id)
    if (!doc) {
      return HttpResponse.json({ errors: ["Not found"] }, { status: 404 })
    }
    return HttpResponse.json(doc as unknown as JsonBodyType)
  })

export const payloadErrorHandler = ({
  collection,
  status = 500,
  body = { errors: ["Server error"] },
}: {
  collection: string
  status?: number
  body?: JsonBodyType
}) =>
  http.all(`/api/${collection}/*`, () => HttpResponse.json(body, { status }))
