import type { TextFieldSingleValidation } from "payload"

const SLUG_FORMAT_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
const SLUG_MIN_LENGTH = 2
const SLUG_MAX_LENGTH = 40

/**
 * Builds a Payload text-field validator enforcing the shared slug format
 * (lowercase kebab-case, 2–40 chars) and rejecting values `isReserved` flags.
 */
export const createSlugValidator = ({
  isReserved,
}: {
  isReserved: (value: string) => boolean
}): TextFieldSingleValidation => {
  const validate: TextFieldSingleValidation = (value): string | true => {
    if (value === undefined || value === null || value === "") {
      return true
    }
    if (typeof value !== "string") {
      return "Slug must be a string."
    }
    if (value.length < SLUG_MIN_LENGTH || value.length > SLUG_MAX_LENGTH) {
      return `Slug must be ${SLUG_MIN_LENGTH}-${SLUG_MAX_LENGTH} characters.`
    }
    if (!SLUG_FORMAT_RE.test(value)) {
      return "Slug must be lowercase letters, numbers, and single hyphens only."
    }
    if (isReserved(value)) {
      return "That slug is reserved. Please choose another."
    }
    return true
  }

  return validate
}
