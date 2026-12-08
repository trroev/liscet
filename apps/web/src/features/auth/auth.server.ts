import "server-only"
import { createAuth } from "@repo/auth"
import { db } from "@repo/db/client"
import {
  deletePractitioner,
  linkPractitioner,
  updatePractitioner,
} from "@repo/db/practitioner"
import { captureException } from "@repo/logger/observability"
import type { PractitionerSyncSource } from "./lib/build-practitioner-sync-data"
import { buildPractitionerSyncData } from "./lib/build-practitioner-sync-data"

type SyncedUser = Readonly<PractitionerSyncSource & { id: string }>

/**
 * Reports a Practitioner sync failure to Sentry without blocking the
 * BetterAuth operation that triggered it.
 */
const safe =
  (fn: (user: SyncedUser) => Promise<void>) =>
  async (user: SyncedUser): Promise<void> => {
    try {
      await fn(user)
    } catch (cause) {
      captureException(cause)
    }
  }

export const auth = createAuth({
  options: {
    trustedOrigins: ["https://liscet.localhost", "https://*.liscet.localhost"],
    databaseHooks: {
      user: {
        create: {
          after: safe((user) =>
            linkPractitioner({
              betterAuthId: user.id,
              db,
              profile: buildPractitionerSyncData({ user }),
            })
          ),
        },
        update: {
          after: safe((user) =>
            updatePractitioner({
              betterAuthId: user.id,
              db,
              profile: buildPractitionerSyncData({ user }),
            })
          ),
        },
        delete: {
          after: safe((user) =>
            deletePractitioner({ betterAuthId: user.id, db })
          ),
        },
      },
    },
  },
})
