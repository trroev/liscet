import "server-only"

import { auth } from "~/features/auth/auth.server"

type HasUserPasswordInput = {
  readonly betterAuthId: string
}

/**
 * Whether the user can sign in with a password, which a user who signed up
 * through Google cannot until they set one.
 */
export const hasUserPassword = async ({
  betterAuthId,
}: HasUserPasswordInput): Promise<boolean> => {
  const ctx = await auth.$context
  const accounts = await ctx.internalAdapter.findAccounts(betterAuthId)
  return accounts.some(
    (account) =>
      account.providerId === "credential" && Boolean(account.password)
  )
}
