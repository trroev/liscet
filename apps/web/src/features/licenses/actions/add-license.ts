"use server"

import "server-only"

import { db } from "@repo/db/client"
import { addLicense as saveLicense } from "@repo/db/practitioner"
import { scopeSentry } from "@repo/logger/observability"
import { z } from "zod"
import type { ActionResult } from "~/lib/action-result"
import { authedAction } from "~/lib/authed-action"
import {
  EXPIRY_AFTER_ISSUE_ERROR,
  isExpiryAfterIssue,
  licenseFields,
} from "~/lib/license-fields"
import { formatLicenseLabel } from "~/lib/license-label"
import { findLicenseOption } from "~/lib/license-options"
import { toLicenseView } from "../lib/to-license-view"
import type { LicenseView } from "../lib/types"

export type { AddLicenseInput } from "../lib/types"

const inputSchema = z
  .object(licenseFields)
  .refine(isExpiryAfterIssue, EXPIRY_AFTER_ISSUE_ERROR)

/**
 * Add a License for the signed-in Practitioner. Their logged Courses are
 * credited to it in the same write.
 */
export const addLicense = authedAction(
  inputSchema,
  async ({ user, input }): Promise<ActionResult<LicenseView>> => {
    const option = findLicenseOption(input.licenseOption)
    if (!option) {
      return {
        code: "INVALID_INPUT",
        message: "Select a state and license type.",
        status: "error",
      }
    }

    const outcome = await saveLicense({
      db,
      license: {
        expiresAt: new Date(input.expiresAt),
        issuedAt: new Date(input.issuedAt),
        licenseNumber: input.licenseNumber.trim(),
        licenseType: option.licenseType,
        state: option.state,
      },
      practitionerId: user.id,
    })

    if (outcome.status === "duplicate") {
      return {
        code: "DUPLICATE",
        message: `You already have a ${formatLicenseLabel(option)} license.`,
        status: "error",
      }
    }

    scopeSentry({
      license: {
        licenseType: outcome.license.licenseType,
        state: outcome.license.state,
      },
    })

    return { data: toLicenseView(outcome.license), status: "success" }
  }
)
