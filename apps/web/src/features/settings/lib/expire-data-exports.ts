import "server-only"

import { env } from "@repo/env/blob"
import { createLogger } from "@repo/logger"
import { captureException } from "@repo/logger/observability"
import { del, list } from "@vercel/blob"

import {
  DATA_EXPORT_PATH_PREFIX,
  EXPORT_LINK_TTL_MS,
} from "./data-export-storage"

export type ExpireDataExportsSummary = {
  readonly deleted: number
  readonly failed: number
  readonly scanned: number
}

const log = createLogger({ name: "cron.expire-data-exports" })

/**
 * Delete every data export blob uploaded longer ago than the export link
 * lifetime, listing the private store a page at a time. Once its link has
 * lapsed an export cannot be downloaded, so nothing a Practitioner can reach
 * is lost. A failed delete is reported and the run carries on; the next run
 * retries it.
 */
export const expireDataExports = async ({
  now,
}: {
  readonly now: Date
}): Promise<ExpireDataExportsSummary> => {
  const cutoff = now.getTime() - EXPORT_LINK_TTL_MS
  const summary = { deleted: 0, failed: 0, scanned: 0 }
  let cursor: string | undefined
  let hasMore = true

  while (hasMore) {
    const page = await list({
      cursor,
      prefix: DATA_EXPORT_PATH_PREFIX,
      token: env.BLOB_PRIVATE_READ_WRITE_TOKEN,
    })

    for (const blob of page.blobs) {
      summary.scanned += 1

      if (blob.uploadedAt.getTime() >= cutoff) {
        continue
      }

      try {
        await del(blob.pathname, { token: env.BLOB_PRIVATE_READ_WRITE_TOKEN })
        summary.deleted += 1
      } catch (error) {
        summary.failed += 1
        log
          .withError(error)
          .withMetadata({ pathname: blob.pathname })
          .error("failed to delete expired data export")
        captureException(error)
      }
    }

    ;({ cursor, hasMore } = page)
  }

  return summary
}
