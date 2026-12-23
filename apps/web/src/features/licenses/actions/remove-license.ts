"use server"

import "server-only"

import type { ActionResult } from "~/lib/action-result"

import { db } from "@repo/db/client"
import { removeLicense as deleteLicense } from "@repo/db/practitioner"
import { z } from "zod"

import { authedAction } from "~/lib/authed-action"

const inputSchema = z.object({
  licenseId: z.string().min(1, "A license is required."),
})

export type RemoveLicenseInput = z.infer<typeof inputSchema>

export const removeLicense = authedAction(
  inputSchema,
  async ({ user, input }): Promise<ActionResult<void>> => {
    const isRemoved = await deleteLicense({
      db,
      licenseId: input.licenseId,
      practitionerId: user.id,
    })

    if (!isRemoved) {
      return {
        code: "NOT_FOUND",
        message: "License not found.",
        status: "error",
      }
    }

    return { data: undefined, status: "success" }
  },
)
