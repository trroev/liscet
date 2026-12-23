// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest"

import type { ProgressSummary } from "@repo/rules-engine/types/ProgressSummary"
import type { LicenseSummaryView } from "../../lib/types"

import { renderWithProviders } from "@repo/testing/render"
import { cleanup, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { LicenseProgressCard } from "./license-progress-card"

const TODAY = new Date("2026-06-11T00:00:00.000Z")
const RENEWS_AT = new Date("2027-06-11T00:00:00.000Z")
const NOTHING_CREDITED_RE =
  /none of your logged courses count toward this license yet/iu
const RULES_UNAVAILABLE_RE =
  /progress tracking for this license isn't available/iu

const OVER_CAP_RE = /count toward this total/iu

const summary = (
  overrides: Partial<ProgressSummary> = {},
): ProgressSummary => ({
  categoryProgress: [],
  formatConstraintProgress: [],
  isComplete: false,
  approvingBodyCapProgress: [],
  renewsAt: RENEWS_AT,
  requiredHours: 40,
  specialRequirementProgress: [],
  totalCreditedHours: 0,
  ...overrides,
})

const view = (summaryValue: ProgressSummary | null): LicenseSummaryView => ({
  id: "license-1",
  licenseNumber: "ABC-123",
  licenseType: "LCSW",
  state: "CA",
  summary: summaryValue,
})

afterEach(() => {
  cleanup()
})

describe("LicenseProgressCard", () => {
  it("renders the license label and an in-progress state", () => {
    renderWithProviders(
      <LicenseProgressCard
        hasCourses
        today={TODAY}
        userSlug="trevor"
        view={view(
          summary({
            categoryProgress: [
              { category: "law-and-ethics", credited: 3, required: 6 },
            ],
            totalCreditedHours: 12,
          }),
        )}
      />,
    )
    expect(screen.getByText("California — LCSW")).toBeInTheDocument()
    expect(screen.getByText("In progress")).toBeInTheDocument()
    expect(screen.getByText("12 / 40 hrs")).toBeInTheDocument()
    expect(screen.getByText("Renews Jun 11, 2027")).toBeInTheDocument()
    expect(screen.getByText("Law And Ethics")).toBeInTheDocument()
  })

  it("shows the first-course CTA when no hours are credited", () => {
    renderWithProviders(
      <LicenseProgressCard
        hasCourses={false}
        today={TODAY}
        userSlug="trevor"
        view={view(summary())}
      />,
    )
    const cta = screen.getByRole("button", { name: "Log your first course" })
    expect(cta).toHaveAttribute("href", "/trevor/courses/new")
  })

  it("explains logged courses that earn nothing toward this license", () => {
    renderWithProviders(
      <LicenseProgressCard
        hasCourses
        today={TODAY}
        userSlug="trevor"
        view={view(summary())}
      />,
    )
    expect(screen.getByText(NOTHING_CREDITED_RE)).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Review your courses" }),
    ).toHaveAttribute("href", "/trevor/courses")
    expect(
      screen.queryByRole("button", { name: "Log your first course" }),
    ).not.toBeInTheDocument()
  })

  it("marks a complete license", () => {
    renderWithProviders(
      <LicenseProgressCard
        hasCourses
        today={TODAY}
        userSlug="trevor"
        view={view(summary({ isComplete: true, totalCreditedHours: 40 }))}
      />,
    )
    expect(screen.getByText("Complete")).toBeInTheDocument()
  })

  it("explains the hours each exceeded cap leaves out of the total", () => {
    renderWithProviders(
      <LicenseProgressCard
        hasCourses
        today={TODAY}
        userSlug="trevor"
        view={view(
          summary({
            approvingBodyCapProgress: [
              {
                approvingBodies: ["APA", "NBCC"],
                creditedHours: 9,
                kind: "max-fraction",
                limitHours: 7.5,
                satisfied: false,
              },
            ],
            formatConstraintProgress: [
              {
                creditedHours: 12,
                formats: ["home-study"],
                kind: "max-hours",
                limitHours: 10,
                satisfied: false,
              },
            ],
            totalCreditedHours: 17.5,
          }),
        )}
      />,
    )
    expect(
      screen.getByText(
        "At most 10 of your 12 Home Study hours count toward this total.",
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        "At most 7.5 of your 9 hours approved by APA or NBCC count toward this total.",
      ),
    ).toBeInTheDocument()
  })

  it("says nothing about caps that aren't exceeded or unmet format minimums", () => {
    renderWithProviders(
      <LicenseProgressCard
        hasCourses
        today={TODAY}
        userSlug="trevor"
        view={view(
          summary({
            formatConstraintProgress: [
              {
                creditedHours: 10,
                formats: ["home-study"],
                kind: "max-hours",
                limitHours: 10,
                satisfied: true,
              },
              {
                creditedHours: 4,
                formats: ["live", "in-person"],
                kind: "min-hours",
                limitHours: 22.5,
                satisfied: false,
              },
            ],
            totalCreditedHours: 14,
          }),
        )}
      />,
    )
    expect(screen.queryByText(OVER_CAP_RE)).not.toBeInTheDocument()
  })

  it("renders a fallback when no rule set is available", () => {
    renderWithProviders(
      <LicenseProgressCard
        hasCourses
        today={TODAY}
        userSlug="trevor"
        view={view(null)}
      />,
    )
    expect(screen.getByText(RULES_UNAVAILABLE_RE)).toBeInTheDocument()
  })
})
