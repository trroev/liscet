import { betterAuth } from "better-auth"
import { memoryAdapter } from "better-auth/adapters/memory"
import { APIError } from "better-auth/api"
import { describe, expect, it } from "vitest"

import { friendlyOAuthErrorMessage, GENERIC_AUTH_ERROR_MESSAGE } from "./errors"
import { parseSignupAllowlist, signupAllowlist } from "./signup-allowlist"

const PASSWORD = "Passw0rd!Passw0rd"

const createTestAuth = ({ allowlist }: { allowlist: readonly string[] }) =>
  betterAuth({
    database: memoryAdapter({ user: [], session: [], account: [] }),
    secret: "test-secret-at-least-32-characters-long",
    baseURL: "http://localhost:3000",
    emailAndPassword: { enabled: true },
    plugins: [signupAllowlist({ allowlist })],
  })

const signUp = ({
  auth,
  email,
}: {
  auth: ReturnType<typeof createTestAuth>
  email: string
}) =>
  auth.api.signUpEmail({
    body: { name: "Test Practitioner", email, password: PASSWORD },
  })

describe("signupAllowlist", () => {
  it("rejects sign-up for an email that is not on the allowlist", async () => {
    const auth = createTestAuth({ allowlist: ["known@example.test"] })

    await expect(
      signUp({ auth, email: "stranger@example.test" }),
    ).rejects.toMatchObject({ body: { code: "SIGNUP_NOT_ALLOWED" } })
  })

  it("rejects with a message that becomes a friendly OAuth error code", async () => {
    const auth = createTestAuth({ allowlist: [] })

    const error = await signUp({ auth, email: "stranger@example.test" }).catch(
      (cause: unknown) => cause,
    )

    expect(error).toBeInstanceOf(APIError)
    const { message } = error as APIError
    const oauthErrorCode = message.split(" ").join("_")
    expect(friendlyOAuthErrorMessage({ code: oauthErrorCode })).not.toBe(
      GENERIC_AUTH_ERROR_MESSAGE,
    )
  })

  it("creates the account for an allowlisted email", async () => {
    const auth = createTestAuth({ allowlist: ["known@example.test"] })

    const result = await signUp({ auth, email: "known@example.test" })

    expect(result.user.email).toBe("known@example.test")
  })

  it("matches the allowlist regardless of email case", async () => {
    const auth = createTestAuth({ allowlist: ["Known@Example.test"] })

    const result = await signUp({ auth, email: "KNOWN@example.TEST" })

    expect(result.user.email).toBe("known@example.test")
  })
})

describe("parseSignupAllowlist", () => {
  it("splits a comma-separated list and trims each entry", () => {
    expect(
      parseSignupAllowlist(" one@example.test , two@example.test,"),
    ).toEqual(["one@example.test", "two@example.test"])
  })

  it("closes sign-up entirely when the list is missing or blank", () => {
    expect(parseSignupAllowlist(undefined)).toEqual([])
    expect(parseSignupAllowlist(" , ")).toEqual([])
  })
})
