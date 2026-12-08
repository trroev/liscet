import "server-only"

import { db } from "@repo/db/client"
import type { PractitionerDueForPurge } from "@repo/db/practitioner-purge"
import {
  practitionersDueForPurge,
  purgePractitioner,
} from "@repo/db/practitioner-purge"
import { env } from "@repo/env/blob"
import { createLogger } from "@repo/logger"
import { captureException } from "@repo/logger/observability"
import { del, list } from "@vercel/blob"
import { practitionerDataExportPrefix } from "./data-export-storage"
import { getHardDeleteCutoff } from "./deletion-schedule"

const PAGE_SIZE = 100 as const

export type PurgeSummary = {
  readonly failed: number
  readonly purged: number
  readonly scanned: number
  readonly skipped: number
}

const log = createLogger({ name: "cron.purge-deleted-practitioners" })

const listDataExportPathnames = async ({
  practitionerId,
}: {
  readonly practitionerId: string
}): Promise<ReadonlyArray<string>> => {
  const prefix = practitionerDataExportPrefix({ practitionerId })
  const pathnames: Array<string> = []
  let cursor: string | undefined
  let hasMore = true

  while (hasMore) {
    const page = await list({
      cursor,
      prefix,
      token: env.BLOB_PRIVATE_READ_WRITE_TOKEN,
    })
    pathnames.push(...page.blobs.map((blob) => blob.pathname))
    ;({ cursor, hasMore } = page)
  }

  return pathnames
}

const purgeOne = async ({
  cutoff,
  practitioner,
}: {
  readonly cutoff: Date
  readonly practitioner: PractitionerDueForPurge
}): Promise<"purged" | "skipped"> => {
  const blobPathnames = [
    ...practitioner.certificatePathnames,
    ...(await listDataExportPathnames({
      practitionerId: practitioner.practitionerId,
    })),
  ]

  if (blobPathnames.length > 0) {
    await del(blobPathnames, { token: env.BLOB_PRIVATE_READ_WRITE_TOKEN })
  }

  const isPurged = await purgePractitioner({
    cutoff,
    db,
    practitionerId: practitioner.practitionerId,
  })

  return isPurged ? "purged" : "skipped"
}

/**
 * Hard-delete every Practitioner whose 30-day deletion grace period has run
 * out, one at a time: their certificate and data export blobs first, then
 * the `user` row, whose cascade removes the rest. A failure is reported and
 * the next Practitioner carries on; deleting blobs first makes the retry
 * safe. The row delete re-checks the cutoff, so a Practitioner who cancels
 * mid-run keeps their data, though blobs already deleted in that instant are
 * lost.
 */
export const purgeDeletedPractitioners = async ({
  now,
}: {
  readonly now: Date
}): Promise<PurgeSummary> => {
  const cutoff = getHardDeleteCutoff({ now })
  const summary = { failed: 0, purged: 0, scanned: 0, skipped: 0 }
  let after: string | undefined
  let hasNextPage = true

  while (hasNextPage) {
    const page = await practitionersDueForPurge({
      after,
      cutoff,
      db,
      limit: PAGE_SIZE,
    })

    for (const practitioner of page) {
      summary.scanned += 1

      try {
        summary[await purgeOne({ cutoff, practitioner })] += 1
      } catch (error) {
        summary.failed += 1
        log
          .withError(error)
          .withMetadata({ practitionerId: practitioner.practitionerId })
          .error("failed to purge deleted practitioner")
        captureException(error)
      }
    }

    hasNextPage = page.length === PAGE_SIZE
    after = page.at(-1)?.practitionerId
  }

  return summary
}
