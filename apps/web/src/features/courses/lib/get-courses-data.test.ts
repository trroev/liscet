import type { Course } from "@repo/db/types/Course"
import type { CourseCreditWithLicense } from "@repo/db/types/CourseCredit"

import { beforeEach, describe, expect, it, vi } from "vitest"

const courses = vi.fn()
const creditsForCourses = vi.fn()
const forPractitioner = vi.fn(() => ({ courses, creditsForCourses }))

vi.mock("server-only", () => ({}))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner", () => ({ forPractitioner }))

const course = (id: string): Course => ({
  approvingBody: null,
  certificateBlobPathname: null,
  completedAt: new Date("2027-03-01T00:00:00.000Z"),
  createdAt: new Date("2027-03-01T00:00:00.000Z"),
  format: "live",
  hours: 3,
  id,
  practitionerId: "user-1",
  provider: null,
  subjectCategories: [],
  title: "Ethics 101",
  updatedAt: new Date("2027-03-01T00:00:00.000Z"),
})

const credit = (id: string, courseId: string): CourseCreditWithLicense => ({
  approvingBody: null,
  completedAt: new Date("2027-03-01T00:00:00.000Z"),
  courseId,
  createdAt: new Date("2027-03-01T00:00:00.000Z"),
  creditedCategories: [],
  creditedHours: 3,
  evaluatedAt: new Date("2027-03-01T00:00:00.000Z"),
  format: "live",
  id,
  license: {
    id: "license-1",
    licenseNumber: "ABC-123",
    licenseType: "LCSW",
    state: "CA",
  },
  licenseId: "license-1",
  ruleSetKey: "CA-LCSW",
  ruleSetVersion: 1,
  updatedAt: new Date("2027-03-01T00:00:00.000Z"),
})

describe("getCoursesData", () => {
  beforeEach(() => {
    courses.mockReset()
    creditsForCourses.mockReset()
    forPractitioner.mockClear()
  })

  it("reads the practitioner's courses and their credits", async () => {
    courses.mockResolvedValueOnce([course("course-1")])
    creditsForCourses.mockResolvedValueOnce([])
    const { getCoursesData } = await import("./get-courses-data")

    await getCoursesData("user-1")

    expect(forPractitioner).toHaveBeenCalledWith(
      expect.objectContaining({ practitionerId: "user-1" }),
    )
    expect(creditsForCourses).toHaveBeenCalledWith(["course-1"])
  })

  it("groups credits onto their owning course", async () => {
    courses.mockResolvedValueOnce([course("course-1"), course("course-2")])
    creditsForCourses.mockResolvedValueOnce([
      credit("credit-1", "course-2"),
      credit("credit-2", "course-1"),
      credit("credit-3", "course-2"),
    ])
    const { getCoursesData } = await import("./get-courses-data")

    const { courses: views } = await getCoursesData("user-1")

    expect(
      views.map((view) => ({
        credits: view.credits.map(({ id }) => id),
        id: view.id,
      })),
    ).toEqual([
      { credits: ["credit-2"], id: "course-1" },
      { credits: ["credit-1", "credit-3"], id: "course-2" },
    ])
  })
})
