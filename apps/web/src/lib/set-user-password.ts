import "server-only"

import { headers } from "next/headers"

import { APIError } from "better-auth/api"

import { auth } from "~/features/auth/auth.server"

type SetUserPasswordInput = {
  readonly newPassword: string
}

export type SetUserPasswordOutcome = "set" | "already-set"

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
