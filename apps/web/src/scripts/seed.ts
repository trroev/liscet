import { fileURLToPath } from "node:url"
import { config } from "@dotenvx/dotenvx"
import { createAuth } from "@repo/auth"
import { db } from "@repo/db/client"
import { users } from "@repo/db/schema"
import { SEED_PRACTITIONERS } from "@repo/db-seed/fixtures"
import { seed } from "@repo/db-seed/seed"
import { env } from "@repo/env/database"
import { createLogger } from "@repo/logger"

const log = createLogger({ name: "scripts.seed" })

const PRODUCTION_ENV_FILE = fileURLToPath(
  new URL("../../.env.production", import.meta.url)
)
const ENV_KEYS_FILE = fileURLToPath(new URL("../../.env.keys", import.meta.url))

/**
 * Production's `DATABASE_URL`, decrypted from the committed `.env.production`
 * with `DOTENV_PRIVATE_KEY_PRODUCTION` (set on Vercel) or the local
 * `.env.keys`. Returns `null` when it cannot be decrypted, so the seed guard
 * refuses rather than guessing.
 */
const resolveProductionDatabaseUrl = (): string | null => {
  const production: Record<string, string> = {}
  const { error } = config({
    envKeysFile: ENV_KEYS_FILE,
    path: PRODUCTION_ENV_FILE,
    processEnv: production,
    quiet: true,
  })
  const url: string | undefined = production.DATABASE_URL
  if (
    error !== undefined ||
    url === undefined ||
    url.startsWith("encrypted:")
  ) {
    return null
  }
  return url
}

/**
 * A CLI-local BetterAuth whose create hook mirrors the identity into `users`.
 * The app's instance (features/auth/auth.server.ts) is `server-only`, so it
 * cannot load under `tsx`, and it reports sync failures instead of throwing,
 * where the seed should fail loudly. The fixture emails are added to the
 * sign-up allowlist: previews build with production's `SIGNUP_ALLOWLIST`,
 * which does not list them.
 */
const auth = createAuth({
  options: {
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
  },
  additionalSignupEmails: SEED_PRACTITIONERS.map(({ email }) => email),
})

try {
  const summary = await seed({
    auth,
    db,
    target: {
      databaseUrl: env.DATABASE_URL,
      productionDatabaseUrl: resolveProductionDatabaseUrl(),
    },
  })
  log.withMetadata(summary).info("seed complete")
} catch (err) {
  log.withError(err).error("seed failed")
  process.exitCode = 1
} finally {
  await db.$client.end()
}
