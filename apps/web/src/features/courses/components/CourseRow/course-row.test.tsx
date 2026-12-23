import "@testing-library/jest-dom/vitest"
import type { CourseView } from "../../lib/types"

import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { CourseRow } from "./course-row"

// @vitest-environment jsdom

vi.mock("../CertificateViewer", () => ({
  CertificateViewer: ({ courseId }: { courseId: string }) => (
    <div data-testid="certificate-download">{courseId}</div>
  ),
}))

vi.mock("../RemoveCourseDialog", () => ({
  RemoveCourseDialog: () => null,
}))

const baseCourse: CourseView = {
  completedAt: "2027-03-01T00:00:00.000Z",
  credits: [],
  format: "live",
  hasCertificate: false,
  hours: 3,
  id: "course-1",
  provider: "Provider Inc",
  subjectCategories: ["Ethics"],
  title: "Ethics 101",
}

describe("CourseRow", () => {
  afterEach(() => {
    cleanup()
  })

  it("shows a not-yet-credited badge when there are no credits", () => {
    render(<CourseRow course={baseCourse} userSlug="jane" />)
    expect(screen.getByText("Not yet credited")).toBeInTheDocument()
  })

  it("lists per-license credited hours and categories", () => {
    render(
      <CourseRow
        course={{
          ...baseCourse,
          credits: [
            {
              creditedCategories: ["Ethics", "Law"],
              creditedHours: 3,
              id: "credit-1",
              licenseLabel: "CA LCSW",
              licenseNumber: "ABC-123",
            },
          ],
        }}
        userSlug="jane"
      />,
    )

    expect(screen.getByText("CA LCSW · #ABC-123")).toBeInTheDocument()
    expect(screen.getByText("Ethics, Law")).toBeInTheDocument()
  })

  it("renders the certificate download only when a certificate exists", () => {
    const { rerender } = render(
      <CourseRow course={baseCourse} userSlug="jane" />,
    )
    expect(screen.queryByTestId("certificate-download")).not.toBeInTheDocument()

    rerender(
      <CourseRow
        course={{ ...baseCourse, hasCertificate: true }}
        userSlug="jane"
      />,
    )
    expect(screen.getByTestId("certificate-download")).toHaveTextContent(
      "course-1",
    )
  })
})
