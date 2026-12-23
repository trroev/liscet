import type { Course } from "@repo/db/types/Course"
import type { CourseCreditWithLicense } from "@repo/db/types/CourseCredit"

import { describe, expect, it } from "vitest"

import { toCourseView } from "./to-course-view"

const baseCourse: Course = {
  approvingBody: null,
  certificateBlobPathname: null,
  completedAt: new Date("2027-03-01T00:00:00.000Z"),
  createdAt: new Date("2027-03-02T00:00:00.000Z"),
  format: "live",
  hours: 3,
  id: "course-1",
  practitionerId: "user-1",
  provider: "Provider Inc",
  subjectCategories: ["Ethics"],
  title: "Ethics 101",
  updatedAt: new Date("2027-03-02T00:00:00.000Z"),
}

const baseCredit: CourseCreditWithLicense = {
  approvingBody: null,
  completedAt: new Date("2027-03-01T00:00:00.000Z"),
  courseId: "course-1",
  createdAt: new Date("2027-03-02T00:00:00.000Z"),
  creditedCategories: ["ethics"],
  creditedHours: 3,
  evaluatedAt: new Date("2027-03-02T00:00:00.000Z"),
  format: "live",
  id: "credit-1",
  license: {
    id: "license-1",
    licenseNumber: "ABC-123",
    licenseType: "LCSW",
    state: "CA",
  },
  licenseId: "license-1",
  ruleSetKey: "CA-LCSW",
  ruleSetVersion: 1,
  updatedAt: new Date("2027-03-02T00:00:00.000Z"),
}

describe("toCourseView", () => {
  it("maps a course and its credits to a view", () => {
    const view = toCourseView({ course: baseCourse, credits: [baseCredit] })

    expect(view).toEqual({
      completedAt: "2027-03-01T00:00:00.000Z",
      credits: [
        {
          creditedCategories: ["ethics"],
          creditedHours: 3,
          id: "credit-1",
          licenseLabel: "CA LCSW",
          licenseNumber: "ABC-123",
        },
      ],
      format: "live",
      hasCertificate: false,
      hours: 3,
      id: "course-1",
      provider: "Provider Inc",
      subjectCategories: ["Ethics"],
      title: "Ethics 101",
    })
  })

  it("reports hasCertificate when a certificate is attached", () => {
    const view = toCourseView({
      course: {
        ...baseCourse,
        certificateBlobPathname: "certificates/cert-abc.pdf",
      },
      credits: [],
    })
    expect(view.hasCertificate).toBe(true)
  })
})
