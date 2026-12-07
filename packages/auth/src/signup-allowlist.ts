import type { BetterAuthPlugin } from "better-auth"
import { APIError } from "better-auth/api"

/**
 * better-auth turns a rejected OAuth sign-up's error message into the
 * `?error=` code by joining its words with underscores, so this message
 * arrives on the sign-in page as `signup_not_allowed`.
 */
const SIGNUP_NOT_ALLOWED_ERROR = {
  code: "SIGNUP_NOT_ALLOWED",
  message: "signup not allowed",
} as const satisfies { code: string; message: string }

/**
 * Parses the comma-separated `SIGNUP_ALLOWLIST` value. A missing or blank
 * value yields an empty list, which closes sign-up to everyone: env validation
 * can be skipped (`SKIP_ENV_VALIDATION`), so this must fail closed on its own.
 */
export const parseSignupAllowlist = (
  raw: string | undefined
): ReadonlyArray<string> =>
  (raw ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)

/**
 * Closes sign-up to the given allowlist (ADR 0004). The check runs before
 * better-auth creates a user, so it covers email/password sign-up and a first
 * social sign-in alike, while existing users sign in untouched.
 */
export const signupAllowlist = ({
  allowlist,
}: {
  allowlist: ReadonlyArray<string>
}): BetterAuthPlugin => {
  const allowed = new Set(allowlist.map((email) => email.toLowerCase()))
  return {
    id: "signup-allowlist",
    init: () => ({
      options: {
        databaseHooks: {
          user: {
            create: {
              before: (user) => {
                if (!allowed.has(user.email.toLowerCase())) {
                  throw APIError.from("FORBIDDEN", SIGNUP_NOT_ALLOWED_ERROR)
                }
                return Promise.resolve()
              },
            },
          },
        },
      },
    }),
  }
}
