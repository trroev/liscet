"use server"

import "server-only"

import { db } from "@repo/db/client"
import { updateLicense as saveLicense } from "@repo/db/practitioner"
import { scopeSentry } from "@repo/logger/observability"
import { z } from "zod"
import type { ActionResult } from "~/lib/action-result"
import { authedAction } from "~/lib/authed-action"
import { isRenewalCycleMonths } from "../lib/renewal-cycle"
import { toLicenseView } from "../lib/to-license-view"
import type { LicenseView } from "../lib/types"

export type { LicenseView, UpdateLicenseInput } from "../lib/types"

const inputSchema = z.object({
  expiresAt: z.iso.date("Enter a valid expiration date."),
  licenseId: z.string().min(1, "A license is required."),
  renewalCycleMonths: z
    .number()
    .refine(isRenewalCycleMonths, "Select a valid renewal cycle."),
})

export const updateLicense = authedAction(
  inputSchema,
  async ({ user, input }): Promise<ActionResult<LicenseView>> => {
    const updated = await saveLicense({
      db,
      licenseId: input.licenseId,
      practitionerId: user.id,
      values: {
        expiresAt: new Date(input.expiresAt),
        renewalCycleMonths: input.renewalCycleMonths,
      },
    })

    if (updated === null) {
      return {
        code: "NOT_FOUND",
        message: "License not found.",
        status: "error",
      }
    }

    scopeSentry({
      license: { licenseType: updated.licenseType, state: updated.state },
    })

    return { data: toLicenseView(updated), status: "success" }
  }
)
