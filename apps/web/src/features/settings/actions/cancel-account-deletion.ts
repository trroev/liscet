"use server"

import "server-only"

import type { ActionResult } from "~/lib/action-result"

import { revalidatePath } from "next/cache"

import { db } from "@repo/db/client"
import { setDeletedAt } from "@repo/db/practitioner"

import { authedAction } from "~/lib/authed-action"

export type CancelAccountDeletionResult = ActionResult<void>

export const cancelAccountDeletion = authedAction<
  void,
  CancelAccountDeletionResult
>(async ({ user }) => {
  await setDeletedAt({ db, deletedAt: null, practitionerId: user.id })

  if (user.slug) {
    revalidatePath(`/${user.slug}/settings/account`)
  }

  return { status: "success", data: undefined }
})
