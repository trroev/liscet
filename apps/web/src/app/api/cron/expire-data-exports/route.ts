import { env } from "@repo/env/app"
import { createLogger } from "@repo/logger"
import { captureException } from "@repo/logger/observability"

import { expireDataExports } from "~/features/settings/lib/expire-data-exports"

const log = createLogger({ name: "cron.expire-data-exports" })

export async function GET(request: Request): Promise<Response> {
  if (request.headers.get("authorization") !== `Bearer ${env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 })
  }

  try {
    const summary = await expireDataExports({ now: new Date() })

    log.withMetadata(summary).info("data export expiry complete")

    return Response.json(summary)
  } catch (error) {
    log.withError(error).error("data export expiry failed")
    captureException(error)

    return new Response("Internal Server Error", { status: 500 })
  }
}
