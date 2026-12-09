"use server"

import "server-only"

import { friendlyAuthMessage } from "@repo/auth/errors"
import { revalidatePath } from "next/cache"
import { match } from "ts-pattern"
import { z } from "zod"
import type { ActionResult } from "~/lib/action-result"
import { authedAction } from "~/lib/authed-action"
import { setUserPassword } from "~/lib/set-user-password"

const setPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
})

export type SetPasswordInput = z.infer<typeof setPasswordSchema>
export type SetPasswordResult = ActionResult<void>

/**
 * Adds a password to a Practitioner who signed up through Google, so they can
 * also sign in by email and confirm account deletion.
 */
export const setPassword = authedAction(
  setPasswordSchema,
  async ({ user, input }): Promise<SetPasswordResult> => {
    const outcome = await setUserPassword({ newPassword: input.newPassword })
    return match(outcome)
      .with("set", (): SetPasswordResult => {
        if (user.slug) {
          revalidatePath(`/${user.slug}/settings/account`)
        }
        return { status: "success", data: undefined }
      })
      .with(
        "already-set",
        (): SetPasswordResult => ({
          status: "error",
          message: friendlyAuthMessage({ code: "PASSWORD_ALREADY_SET" }),
        })
      )
      .exhaustive()
  }
)
