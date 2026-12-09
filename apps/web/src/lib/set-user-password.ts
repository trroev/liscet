import "server-only"

import { APIError } from "better-auth/api"
import { headers } from "next/headers"
import { auth } from "~/features/auth/auth.server"

type SetUserPasswordInput = {
  readonly newPassword: string
}

export type SetUserPasswordOutcome = "set" | "already-set"

/**
 * Adds a password to the signed-in user's account, so a user who signed up
 * through Google can also sign in by email. better-auth refuses when the
 * account already has one; changing a password is a different flow.
 */
export const setUserPassword = async ({
  newPassword,
}: SetUserPasswordInput): Promise<SetUserPasswordOutcome> => {
  try {
    await auth.api.setPassword({
      body: { newPassword },
      headers: await headers(),
    })
    return "set"
  } catch (error) {
    if (
      error instanceof APIError &&
      error.body?.code === "PASSWORD_ALREADY_SET"
    ) {
      return "already-set"
    }
    throw error
  }
}
