import { describe, expect, it } from "vitest"
import { toEvaluatedCourse } from "./to-evaluated-course"

const course = {
  completedAt: new Date("2025-06-01T00:00:00.000Z"),
  format: "live",
  hours: 10,
  id: "course-1",
  provider: "APA",
  subjectCategories: ["law-and-ethics"],
} as const

describe("toEvaluatedCourse", () => {
  it("maps a Course into the rules-engine input shape", () => {
    expect(
      toEvaluatedCourse({
        ...course,
        subjectCategories: [...course.subjectCategories],
      })
    ).toEqual({
      approvingBody: "APA",
      completedAt: new Date("2025-06-01T00:00:00.000Z"),
      courseId: "course-1",
      format: "live",
      hours: 10,
      subjectCategories: ["law-and-ethics"],
    })
  })

  it("maps a missing provider to a null approving body", () => {
    expect(
      toEvaluatedCourse({ ...course, provider: null, subjectCategories: [] })
        .approvingBody
    ).toBeNull()
  })
})
