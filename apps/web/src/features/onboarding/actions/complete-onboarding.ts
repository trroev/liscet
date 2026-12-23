"use server"

import "server-only"

import type {
  CompleteOnboardingInput,
  CompleteOnboardingResult,
} from "../lib/types"

import { db } from "@repo/db/client"
import { completeOnboarding as saveOnboarding } from "@repo/db/practitioner"
import { isReservedSlug } from "@repo/utils/reservedSlug"
import { z } from "zod"

import { authedAction } from "~/lib/authed-action"
import {
  EXPIRY_AFTER_ISSUE_ERROR,
  isExpiryAfterIssue,
  licenseFields,
} from "~/lib/license-fields"
import { findLicenseOption } from "~/lib/license-options"
import {
  formatSlug,
  SLUG_MAX_LENGTH,
  SLUG_MIN_LENGTH,
  validateSlugFormat,
} from "../lib/slug"
import { suggestAvailableSlug } from "./suggest-available-slug"

export type {
  CompleteOnboardingData,
  CompleteOnboardingErrorCode,
  CompleteOnboardingInput,
  CompleteOnboardingResult,
} from "../lib/types"

const inputSchema = z
  .object({
    ...licenseFields,
    slug: z
      .string()
      .min(SLUG_MIN_LENGTH, "Slug is too short.")
      .max(SLUG_MAX_LENGTH, "Slug is too long."),
  })
  .refine(isExpiryAfterIssue, EXPIRY_AFTER_ISSUE_ERROR)

export const completeOnboarding: (
  input: CompleteOnboardingInput,
) => Promise<CompleteOnboardingResult> = authedAction(
  inputSchema,
  async ({ user, input }): Promise<CompleteOnboardingResult> => {
    const slug = formatSlug(input.slug)
    if (validateSlugFormat(slug) !== null) {
      return {
        status: "error",
        code: "SLUG_INVALID",
        message:
          "Slug must be 2–40 characters of lowercase letters, numbers, and single hyphens.",
      }
    }

    if (isReservedSlug(slug)) {
      const suggestion = await suggestAvailableSlug({ base: slug })
      return {
        status: "error",
        code: "SLUG_RESERVED",
        message: "That slug is reserved. Try another.",
        suggestion,
      }
    }

    const option = findLicenseOption(input.licenseOption)
    if (!option) {
      return {
        status: "error",
        code: "INVALID_INPUT",
        message: "Select a state and license type.",
      }
    }

    const outcome = await saveOnboarding({
      db,
      license: {
        expiresAt: new Date(input.expiresAt),
        issuedAt: new Date(input.issuedAt),
        licenseNumber: input.licenseNumber.trim(),
        licenseType: option.licenseType,
        state: option.state,
      },
      practitionerId: user.id,
      slug,
    })

    if (outcome.status === "slug-taken") {
      const suggestion = await suggestAvailableSlug({ base: slug })
      return {
        status: "error",
        code: "SLUG_TAKEN",
        message: "That slug is taken. Try another.",
        suggestion,
      }
    }

    return {
      status: "success",
      data: { userSlug: slug },
    }
  },
)
