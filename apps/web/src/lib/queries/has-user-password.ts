import "server-only"

import { auth } from "~/features/auth/auth.server"

type HasUserPasswordInput = {
  readonly betterAuthId: string
}

export const hasUserPassword = async ({
  betterAuthId,
}: HasUserPasswordInput): Promise<boolean> => {
  const ctx = await auth.$context
  const accounts = await ctx.internalAdapter.findAccounts(betterAuthId)
  return accounts.some(
    (account) =>
      account.providerId === "credential" && Boolean(account.password),
  )
}
