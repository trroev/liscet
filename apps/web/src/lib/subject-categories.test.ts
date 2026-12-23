import { describe, expect, it } from "vitest"

import { formatCategoryLabel } from "./subject-categories"

describe("formatCategoryLabel", () => {
  it("title-cases a kebab-case category key", () => {
    expect(formatCategoryLabel("law-and-ethics")).toBe("Law And Ethics")
  })
})
