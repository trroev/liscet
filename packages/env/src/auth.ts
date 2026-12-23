import { createEnv } from "@t3-oss/env-nextjs"
import { z } from "zod"

import { baseEnvOptions, resolveBaseUrl } from "./shared"

resolveBaseUrl()

const isEmail = (entry: string): boolean => z.email().safeParse(entry).success

/**
 * Comma-separated emails allowed to sign up (ADR 0004). Kept as the raw string
 * because `SKIP_ENV_VALIDATION` bypasses any transform; `@repo/auth` parses it.
 */
const signupAllowlistSchema = z.string().refine(
  (raw) => {
    const entries = raw
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0)
    return entries.length > 0 && entries.every(isEmail)
  },
  { message: "SIGNUP_ALLOWLIST must be a comma-separated list of emails" },
)

const env = createEnv({
  ...baseEnvOptions,
  experimental__runtimeEnv: {
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? process.env.BASE_URL,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    SIGNUP_ALLOWLIST: process.env.SIGNUP_ALLOWLIST,
  },
  server: {
    BETTER_AUTH_SECRET: z.string(),
    BETTER_AUTH_URL: z.string(),
    GOOGLE_CLIENT_ID: z.string(),
    GOOGLE_CLIENT_SECRET: z.string(),
    SIGNUP_ALLOWLIST: signupAllowlistSchema,
  },
})

export { env }
