import { isReservedSlug } from "@repo/utils/reservedSlug"
import type { TextFieldSingleValidation } from "payload"
import { describe, expect, it } from "vitest"
import { createSlugValidator } from "./index"

type ValidateArgs = Parameters<TextFieldSingleValidation>
const run = (
  validate: TextFieldSingleValidation,
  value: string | null | undefined
) => validate(value, {} as ValidateArgs[1])

describe("createSlugValidator", () => {
  const validate = createSlugValidator({ isReserved: isReservedSlug })

  it("treats empty values as valid (handled by `required`)", () => {
    expect(run(validate, undefined)).toBe(true)
    expect(run(validate, null)).toBe(true)
    expect(run(validate, "")).toBe(true)
  })

  it("rejects values that are too short or too long", () => {
    expect(run(validate, "a")).toContain("characters")
    expect(run(validate, "a".repeat(41))).toContain("characters")
  })

  it("rejects non-kebab-case formatting", () => {
    expect(run(validate, "About")).toContain("lowercase")
    expect(run(validate, "a--b")).toContain("lowercase")
  })

  it("rejects reserved slugs via the supplied predicate", () => {
    expect(run(validate, "admin")).toContain("reserved")
    expect(run(validate, "about")).toContain("reserved")
  })

  it("accepts a well-formed, non-reserved slug", () => {
    expect(run(validate, "my-page")).toBe(true)
  })
})
