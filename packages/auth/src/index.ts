import { db } from "@repo/db/client"
import { account, session, user, verification } from "@repo/db/schema/auth"
import { env } from "@repo/env/auth"
import type { BetterAuthOptions } from "better-auth"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { parseSignupAllowlist, signupAllowlist } from "./signup-allowlist"

const schema = { account, session, user, verification }

const createDatabaseAdapter = (): BetterAuthOptions["database"] =>
  drizzleAdapter(db, { provider: "pg", schema })

type CreateAuthInput = {
  /** BetterAuth options layered over the shared defaults. */
  readonly options?: Readonly<Partial<BetterAuthOptions>>
  /**
   * Emails allowed to sign up on top of `SIGNUP_ALLOWLIST`. Only for a
   * CLI-local instance such as the seed; the app's instance must not widen
   * the allowlist.
   */
  readonly additionalSignupEmails?: ReadonlyArray<string>
}

export function createAuth({
  options,
  additionalSignupEmails = [],
}: CreateAuthInput = {}) {
  return betterAuth({
    database: createDatabaseAdapter(),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        prompt: "select_account",
      },
    },
    account: { accountLinking: { enabled: true } },
    user: {
      additionalFields: {
        slug: { type: "string", required: false, input: false, unique: true },
        timezone: { type: "string", required: false, input: false },
        deletedAt: { type: "date", required: false, input: false },
      },
    },
    ...options,
    emailAndPassword: {
      enabled: true,
      revokeSessionsOnPasswordReset: true,
      ...options?.emailAndPassword,
    },
    plugins: [
      signupAllowlist({
        allowlist: [
          ...parseSignupAllowlist(env.SIGNUP_ALLOWLIST),
          ...additionalSignupEmails,
        ],
      }),
      ...(options?.plugins ?? []),
    ],
  })
}

export const auth = createAuth()

export type Session = typeof auth.$Infer.Session.session
export type User = typeof auth.$Infer.Session.user
