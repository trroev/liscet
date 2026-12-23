import { env } from "@repo/env/app"
import { createLogger } from "@repo/logger"
import { captureException } from "@repo/logger/observability"

import { purgeDeletedPractitioners } from "~/features/settings/lib/purge-deleted-practitioners"

const log = createLogger({ name: "cron.purge-deleted-practitioners" })

export async function GET(request: Request): Promise<Response> {
  if (request.headers.get("authorization") !== `Bearer ${env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 })
  }

  try {
    const summary = await purgeDeletedPractitioners({ now: new Date() })

    log.withMetadata(summary).info("deleted practitioner purge complete")

    return Response.json(summary)
  } catch (error) {
    log.withError(error).error("deleted practitioner purge failed")
    captureException(error)

    return new Response("Internal Server Error", { status: 500 })
  }
}
