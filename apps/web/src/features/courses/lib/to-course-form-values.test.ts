import type { Course } from "@repo/db/types/Course"

import { describe, expect, it } from "vitest"

import { toCourseFormValues } from "./to-course-form-values"

const course = {
  approvingBody: null,
  completedAt: new Date("2026-10-16T00:00:00.000Z"),
  format: "in-person",
  hours: 8,
  provider: null,
  subjectCategories: ["test", "ethics", "cat"],
  title: "Another Test",
} as Course

describe("toCourseFormValues", () => {
  it("maps a saved Course onto the form's raw values", () => {
    expect(toCourseFormValues(course)).toEqual({
      approvingBody: "",
      completedAt: "2026-10-16",
      format: "in-person",
      hours: "8",
      provider: "",
      subjectCategories: ["ethics"],
      title: "Another Test",
    })
  })
})
