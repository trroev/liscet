import "server-only"

import { db } from "@repo/db/client"
import { slugTaken } from "@repo/db/practitioner"
import { isReservedSlug } from "@repo/utils/reservedSlug"
import { validateSlugFormat } from "../lib/slug"

const MAX_NUMERIC_SUFFIX = 10

const RANDOM_SUFFIX_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789"
const RANDOM_SUFFIX_LENGTH = 4

const randomSuffix = (): string => {
  let result = ""
  const chars = RANDOM_SUFFIX_CHARS
  for (let i = 0; i < RANDOM_SUFFIX_LENGTH; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

const isCandidateUsable = (candidate: string): boolean =>
  validateSlugFormat(candidate) === null && !isReservedSlug(candidate)

export const suggestAvailableSlug = async ({
  base,
}: Readonly<{ base: string }>): Promise<string> => {
  for (let i = 2; i <= MAX_NUMERIC_SUFFIX; i += 1) {
    const candidate = `${base}-${i}`
    if (!isCandidateUsable(candidate)) {
      continue
    }
    if (!(await slugTaken({ db, slug: candidate }))) {
      return candidate
    }
  }
  return `${base}-${randomSuffix()}`
}
