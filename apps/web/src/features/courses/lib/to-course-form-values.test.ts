import type { Course } from "@repo/db/types/Course"

import { describe, expect, it } from "vitest"

import { toCourseFormValues } from "./to-course-form-values"

const course: Course = {
  approvingBody: null,
  certificateBlobPathname: null,
  completedAt: new Date("2026-10-16T00:00:00.000Z"),
  createdAt: new Date("2026-10-16T00:00:00.000Z"),
  format: "in-person",
  hours: 8,
  id: "course-1",
  practitionerId: "user-1",
  provider: null,
  subjectCategories: ["test", "ethics", "cat"],
  title: "Another Test",
  updatedAt: new Date("2026-10-16T00:00:00.000Z"),
}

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
