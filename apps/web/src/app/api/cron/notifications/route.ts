import { env } from "@repo/env/app"
import { createLogger } from "@repo/logger"
import { captureException } from "@sentry/nextjs"

import { dispatchRenewalNotifications } from "~/features/notifications/dispatch"

const log = createLogger({ name: "cron.notifications" })

export async function GET(request: Request): Promise<Response> {
  if (request.headers.get("authorization") !== `Bearer ${env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 })
  }

  try {
    const summary = await dispatchRenewalNotifications({ now: new Date() })

    log.withMetadata(summary).info("renewal notification dispatch complete")

    return Response.json(summary)
  } catch (error) {
    log.withError(error).error("renewal notification dispatch failed")
    captureException(error)

    return new Response("Internal Server Error", { status: 500 })
  }
}
