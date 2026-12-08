import { createAuth } from "@repo/auth"
import { db } from "@repo/db/client"
import { users } from "@repo/db/schema"
import { assertSeedable } from "@repo/db-seed/assertSeedable"
import { seed } from "@repo/db-seed/seed"
import { createLogger } from "@repo/logger"

assertSeedable()

const log = createLogger({ name: "scripts.seed" })

/**
 * A CLI-local BetterAuth whose create hook mirrors the identity into `users`.
 * The app's instance (features/auth/auth.server.ts) still syncs through
 * Payload, which this script no longer loads.
 */
const auth = createAuth({
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await db
            .insert(users)
            .values({
              betterAuthId: user.id,
              displayName: user.name ?? "",
              email: user.email,
            })
            .onConflictDoUpdate({
              set: { betterAuthId: user.id },
              target: users.email,
            })
        },
      },
    },
  },
})

try {
  const summary = await seed({ auth, db })
  log.withMetadata(summary).info("seed complete")
} catch (err) {
  log.withError(err).error("seed failed")
  process.exitCode = 1
} finally {
  await db.$client.end()
}
