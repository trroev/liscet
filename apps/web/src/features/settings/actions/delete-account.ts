"use server"

import "server-only"

import { db } from "@repo/db/client"
import { setDeletedAt } from "@repo/db/practitioner"
import { revalidatePath } from "next/cache"
import { match } from "ts-pattern"
import { z } from "zod"
import type { ActionResult } from "~/lib/action-result"
import { authedAction } from "~/lib/authed-action"
import { hasUserPassword } from "~/lib/queries/has-user-password"
import { sessionSignedInAt } from "~/lib/queries/session-signed-in-at"
import { verifyUserPassword } from "~/lib/queries/verify-user-password"

const RECENT_SIGN_IN_MS = 24 * 60 * 60 * 1000

const deleteAccountSchema = z.object({
  confirmEmail: z.string().optional(),
  password: z.string().optional(),
})

export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>
export type DeleteAccountData = { deletedAt: string }
export type DeleteAccountResult = ActionResult<DeleteAccountData>

const normalizeEmail = (email: string): string => email.trim().toLowerCase()

/** Why a password does not confirm deletion, or `null` when it does. */
const passwordRefusal = async ({
  betterAuthId,
  password,
}: Readonly<{
  betterAuthId: string
  password: string | undefined
}>): Promise<string | null> => {
  if (!password) {
    return "Password is required."
  }
  const outcome = await verifyUserPassword({ betterAuthId, password })
  return match(outcome)
    .with("valid", () => null)
    .with("invalid", () => "Incorrect password.")
    .with(
      "unavailable",
      () => "Password sign-in is not configured for this account."
    )
    .exhaustive()
}

/**
 * Why a Practitioner without a password may not delete yet, or `null` when
 * they may: they must type their own email, from a sign-in under a day old.
 */
const passwordlessRefusal = async ({
  confirmEmail,
  email,
}: Readonly<{ confirmEmail: string; email: string }>): Promise<
  string | null
> => {
  if (normalizeEmail(confirmEmail) !== normalizeEmail(email)) {
    return "Type your account email exactly as shown."
  }
  const signedInAt = await sessionSignedInAt()
  if (
    signedInAt === null ||
    Date.now() - signedInAt.getTime() > RECENT_SIGN_IN_MS
  ) {
    return "For your security, sign out and sign in again, then delete your account."
  }
  return null
}

/**
 * Schedule the signed-in Practitioner's account for deletion. A Practitioner
 * with a password confirms it; one without (a Google sign-up) types their
 * account email instead, from a sign-in made within the last day.
 */
export const deleteAccount = authedAction(
  deleteAccountSchema,
  async ({ user, input }): Promise<DeleteAccountResult> => {
    const hasPassword = await hasUserPassword({ betterAuthId: user.id })
    const refusal = hasPassword
      ? await passwordRefusal({
          betterAuthId: user.id,
          password: input.password,
        })
      : await passwordlessRefusal({
          confirmEmail: input.confirmEmail ?? "",
          email: user.email,
        })
    if (refusal) {
      return { status: "error", message: refusal }
    }

    const deletedAt = new Date()
    await setDeletedAt({ db, deletedAt, practitionerId: user.id })

    if (user.slug) {
      revalidatePath(`/${user.slug}/settings/account`)
    }

    return { status: "success", data: { deletedAt: deletedAt.toISOString() } }
  }
)
