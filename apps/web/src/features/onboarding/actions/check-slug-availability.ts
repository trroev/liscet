"use server"

import "server-only"

import type { CheckSlugAvailabilityResult } from "../lib/types"

import { db } from "@repo/db/client"
import { slugTaken } from "@repo/db/practitioner"
import { isReservedSlug } from "@repo/utils/reservedSlug"

import { authedAction } from "~/lib/authed-action"
import { formatSlug, validateSlugFormat } from "../lib/slug"
import { suggestAvailableSlug } from "./suggest-available-slug"

export type {
  CheckSlugAvailabilityResult,
  SlugAvailabilityData,
  SlugAvailabilityReason,
} from "../lib/types"

export const checkSlugAvailability = authedAction<
  string,
  CheckSlugAvailabilityResult
>(async ({ input: rawSlug }) => {
  const slug = formatSlug(rawSlug)

  if (validateSlugFormat(slug) !== null) {
    return {
      status: "success",
      data: { available: false, reason: "format" },
    }
  }

  if (isReservedSlug(slug)) {
    const suggestion = await suggestAvailableSlug({ base: slug })
    return {
      status: "success",
      data: { available: false, reason: "reserved", suggestion },
    }
  }

  if (!(await slugTaken({ db, slug }))) {
    return { status: "success", data: { available: true } }
  }

  const suggestion = await suggestAvailableSlug({ base: slug })
  return {
    status: "success",
    data: { available: false, reason: "taken", suggestion },
  }
})
