import { match, P } from "ts-pattern"
import { z } from "zod"

const TRAILING_SLASH = /\/$/u

const NODE_ENVS = [
  "development",
  "production",
  "test",
] as const satisfies ReadonlyArray<string>

const nodeEnvSchema = z.enum(NODE_ENVS)

const baseUrlSchema = z.string().url()

const baseEnvOptions = {
  emptyStringAsUndefined: true,
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
} as const satisfies {
  emptyStringAsUndefined: boolean
  skipValidation: boolean
}

/**
 * Normalizes `process.env.BASE_URL` to an absolute origin.
 *
 * On a Vercel preview the deployment's own URL wins over `BASE_URL`: Next.js
 * loads the committed `.env.production` at runtime, so `BASE_URL` there is the
 * production origin, and previews must point auth and links at themselves.
 */
const resolveBaseUrl = (): void => {
  const resolved = match({
    base: process.env.BASE_URL,
    vercel: process.env.VERCEL_URL,
    branch: process.env.VERCEL_BRANCH_URL,
    vercelEnv: process.env.VERCEL_ENV,
  })
    .with(
      { vercelEnv: "preview", branch: P.string },
      ({ branch }) => `https://${branch}`
    )
    .with(
      { vercelEnv: "preview", vercel: P.string },
      ({ vercel }) => `https://${vercel}`
    )
    .with({ base: P.string.startsWith("http") }, ({ base }) => base)
    .with(
      { base: P.string },
      ({ base }) => `https://${base.replace(TRAILING_SLASH, "")}`
    )
    .with(
      { base: P.nullish, vercel: P.string },
      ({ vercel }) => `https://${vercel}`
    )
    .with({ base: P.nullish, vercel: P.nullish }, () => undefined)
    .exhaustive()

  if (resolved !== undefined) {
    process.env.BASE_URL = resolved
  }
}

export { baseEnvOptions, baseUrlSchema, nodeEnvSchema, resolveBaseUrl }
