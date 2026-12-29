import type { Course } from "@repo/db/types/Course"
import type { CourseCreditWithLicense } from "@repo/db/types/CourseCredit"
import type { License } from "@repo/db/types/License"
import type { Practitioner } from "@repo/db/types/Practitioner"

import { beforeEach, describe, expect, it, vi } from "vitest"

const licenses = vi.fn()
const courses = vi.fn()
const creditsForCourses = vi.fn()
const forPractitioner = vi.fn(() => ({ courses, creditsForCourses, licenses }))

vi.mock("server-only", () => ({}))
vi.mock("@repo/db/client", () => ({ db: {} }))
vi.mock("@repo/db/practitioner", () => ({ forPractitioner }))

const { buildDataExport } = await import("./build-data-export")

const practitioner: Practitioner = {
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  deletedAt: null,
  email: "u@e.co",
  emailVerified: true,
  id: "user-1",
  image: null,
  name: "Pat",
  slug: "pat",
  timezone: "America/New_York",
  updatedAt: new Date("2025-01-01T00:00:00.000Z"),
}

const license: License = {
  coTelehealthRegistrationExpiresAt: new Date("2027-06-30T12:00:00.000Z"),
  coTelehealthRegistrationIsRegistered: true,
  coTelehealthRegistrationRegistrationNumber: "CO-42",
  createdAt: new Date("2025-01-02T00:00:00.000Z"),
  expiresAt: new Date("2027-01-31T12:00:00.000Z"),
  id: "license-1",
  issuedAt: new Date("2025-02-01T12:00:00.000Z"),
  licenseNumber: "ABC-123",
  licenseType: "LCSW",
  practitionerId: "user-1",
  reactivationDate: null,
  state: "CA",
  status: "active",
  updatedAt: new Date("2025-01-02T00:00:00.000Z"),
}

const course = (id: string): Course => ({
  approvingBody: "NBCC",
  certificateBlobPathname: "certificates/cert-abc.pdf",
  completedAt: new Date("2025-06-01T12:00:00.000Z"),
  createdAt: new Date("2025-06-02T00:00:00.000Z"),
  format: "live",
  hours: 6,
  id,
  practitionerId: "user-1",
  provider: "Provider Inc",
  subjectCategories: ["law-and-ethics"],
  title: "Ethics 101",
  updatedAt: new Date("2025-06-02T00:00:00.000Z"),
})

const credit = (id: string, courseId: string): CourseCreditWithLicense => ({
  approvingBody: "APA",
  completedAt: new Date("2025-06-01T12:00:00.000Z"),
  courseId,
  createdAt: new Date("2025-06-02T00:00:00.000Z"),
  creditedCategories: ["law-and-ethics"],
  creditedHours: 6,
  evaluatedAt: new Date("2025-06-02T08:30:00.000Z"),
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
  ruleSetVersion: 2,
  updatedAt: new Date("2025-06-02T00:00:00.000Z"),
})

describe("buildDataExport", () => {
  beforeEach(() => {
    licenses.mockReset()
    courses.mockReset()
    creditsForCourses.mockReset()
    forPractitioner.mockClear()
  })

  it("exports the Practitioner, their Licenses, and their Courses with Course Credits", async () => {
    licenses.mockResolvedValueOnce([license])
    courses.mockResolvedValueOnce([course("course-1")])
    creditsForCourses.mockResolvedValueOnce([credit("credit-1", "course-1")])

    const result = await buildDataExport({ practitioner })

    expect(forPractitioner).toHaveBeenCalledWith(
      expect.objectContaining({ practitionerId: "user-1" })
    )
    expect(result).toEqual({
      courses: [
        {
          approvingBody: "NBCC",
          ceHours: 6,
          completedOn: "2025-06-01",
          courseCredits: [
            {
              approvingBody: "APA",
              creditedCeHours: 6,
              creditedSubjectCategories: ["law-and-ethics"],
              evaluatedAt: "2025-06-02T08:30:00.000Z",
              licenseId: "license-1",
              ruleSetKey: "CA-LCSW",
              ruleSetVersion: 2,
            },
          ],
          format: "live",
          hasCertificate: true,
          id: "course-1",
          provider: "Provider Inc",
          subjectCategories: ["law-and-ethics"],
          title: "Ethics 101",
        },
      ],
      exportedAt: expect.any(String),
      licenses: [
        {
          expiresOn: "2027-01-31",
          id: "license-1",
          issuedOn: "2025-02-01",
          licenseNumber: "ABC-123",
          licenseType: "LCSW",
          reactivatedOn: null,
          state: "CA",
          status: "active",
          telehealthRegistration: {
            expiresOn: "2027-06-30",
            registrationNumber: "CO-42",
          },
        },
      ],
      practitioner: {
        email: "u@e.co",
        name: "Pat",
        slug: "pat",
        timezone: "America/New_York",
      },
    })
    expect(Date.parse(result.exportedAt)).not.toBeNaN()
  })

  it("nests each Course Credit under its own Course", async () => {
    licenses.mockResolvedValueOnce([])
    courses.mockResolvedValueOnce([course("course-1"), course("course-2")])
    creditsForCourses.mockResolvedValueOnce([
      credit("credit-1", "course-2"),
      credit("credit-2", "course-1"),
    ])

    const result = await buildDataExport({ practitioner })

    expect(creditsForCourses).toHaveBeenCalledWith(["course-1", "course-2"])
    expect(
      result.courses.map((exported) => exported.courseCredits.length)
    ).toEqual([1, 1])
  })

  it("exports no Telehealth Registration for an unregistered License", async () => {
    licenses.mockResolvedValueOnce([
      { ...license, coTelehealthRegistrationIsRegistered: false },
    ])
    courses.mockResolvedValueOnce([])
    creditsForCourses.mockResolvedValueOnce([])

    const result = await buildDataExport({ practitioner })

    expect(result.licenses[0]?.telehealthRegistration).toBeNull()
  })
})
