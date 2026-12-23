import type { LicenseSummaryView } from "../../lib/types"

import Link from "next/link"

import { RiCheckLine } from "@remixicon/react"
import { Badge } from "@repo/ui/components/Badge"
import { Button } from "@repo/ui/components/Button"
import { ProgressCircle } from "@repo/ui/components/ProgressCircle"
import { Separator } from "@repo/ui/components/Separator"

import { COURSE_FORMAT_LABELS } from "~/lib/course-format"
import { formatCalendarDate } from "~/lib/format-calendar-date"
import { formatLicenseLabel } from "~/lib/license-label"
import { formatCategoryLabel } from "~/lib/subject-categories"
import { renewalUrgency } from "../../lib/format"
import { CategoryProgressRow } from "../CategoryProgressRow"

const orList = new Intl.ListFormat("en-US", { type: "disjunction" })

export type LicenseProgressCardProps = {
  hasCourses: boolean
  view: LicenseSummaryView
  userSlug: string
  today: Date
}

const Panel = ({
  children,
}: {
  children: React.ReactNode
}): React.JSX.Element => (
  <section className="border-border bg-surface space-y-5 rounded-lg border p-5 sm:p-6">
    {children}
  </section>
)

export const LicenseProgressCard = ({
  hasCourses,
  view,
  userSlug,
  today,
}: LicenseProgressCardProps): React.JSX.Element => {
  const title = formatLicenseLabel(view)

  if (view.summary === null) {
    return (
      <Panel>
        <header className="space-y-1">
          <h2 className="font-display text-heading-md text-text-primary">
            {title}
          </h2>
          <p className="text-body-sm text-text-muted font-sans">
            License #{view.licenseNumber}
          </p>
        </header>
        <p className="text-body-sm text-text-muted font-sans">
          Progress tracking for this license isn&apos;t available yet.
        </p>
      </Panel>
    )
  }

  const { summary } = view
  const renewsAt = new Date(summary.renewsAt)
  const urgency = renewalUrgency(renewsAt, today)
  const ratio =
    summary.requiredHours > 0
      ? summary.totalCreditedHours / summary.requiredHours
      : 1
  const hasCredits = summary.totalCreditedHours > 0
  const minHoursConstraints = summary.formatConstraintProgress.filter(
    (constraint) => constraint.kind === "min-hours",
  )
  const exceededCapNotices = [
    ...summary.formatConstraintProgress
      .filter(({ kind, satisfied }) => kind !== "min-hours" && !satisfied)
      .map(({ creditedHours, formats, limitHours }) => {
        const labels = formats.map((format) => COURSE_FORMAT_LABELS[format])
        return `At most ${limitHours} of your ${creditedHours} ${orList.format(labels)} hours count toward this total.`
      }),
    ...summary.approvingBodyCapProgress
      .filter(({ satisfied }) => !satisfied)
      .map(
        ({ approvingBodies, creditedHours, limitHours }) =>
          `At most ${limitHours} of your ${creditedHours} hours approved by ${orList.format(approvingBodies)} count toward this total.`,
      ),
  ]

  return (
    <Panel>
      <header className="flex flex-wrap-reverse items-end justify-between gap-x-4 gap-y-2">
        <div className="space-y-1">
          <h2 className="font-display text-heading-md text-text-primary">
            {title}
          </h2>
          <p className="text-body-sm text-text-muted font-sans">
            License #{view.licenseNumber}
          </p>
        </div>
        <Badge variant={summary.isComplete ? "success" : "muted"}>
          {summary.isComplete ? (
            <RiCheckLine aria-hidden="true" className="mr-1" size={12} />
          ) : null}
          {summary.isComplete ? "Complete" : "In progress"}
        </Badge>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ProgressCircle
            isComplete={summary.isComplete}
            label={`${title} overall completion`}
            size={32}
            value={ratio}
          />
          <div>
            <p className="text-body text-text-primary font-sans tabular-nums">
              {summary.totalCreditedHours} / {summary.requiredHours} hrs
            </p>
            <p className="text-body-sm text-text-muted font-sans">
              Renews {formatCalendarDate(renewsAt)}
            </p>
          </div>
        </div>
        <Badge variant={urgency.variant}>{urgency.label}</Badge>
      </div>

      {exceededCapNotices.map((notice) => (
        <p className="text-body-sm text-text-secondary font-sans" key={notice}>
          {notice}
        </p>
      ))}

      {hasCredits ? (
        <>
          <Separator />
          <div className="space-y-4">
            {summary.categoryProgress.map((category) => (
              <CategoryProgressRow
                credited={category.credited}
                key={category.category}
                label={formatCategoryLabel(category.category)}
                required={category.required}
              />
            ))}
          </div>

          {summary.specialRequirementProgress.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-body-sm text-text-secondary font-sans tracking-wide uppercase">
                Special requirements
              </h3>
              {summary.specialRequirementProgress.map((requirement) => (
                <CategoryProgressRow
                  credited={requirement.credited}
                  key={requirement.category}
                  label={formatCategoryLabel(requirement.category)}
                  required={requirement.required}
                />
              ))}
            </div>
          )}

          {minHoursConstraints.length > 0 && (
            <div className="space-y-4">
              {minHoursConstraints.map((constraint) => (
                <CategoryProgressRow
                  credited={constraint.creditedHours}
                  key={`min-${constraint.limitHours}`}
                  label="Minimum format hours"
                  required={constraint.limitHours}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <Separator />
          {hasCourses ? (
            <div className="space-y-3">
              <p className="text-body-sm text-text-secondary font-sans">
                None of your logged courses count toward this license yet. A
                course counts when it was completed in this renewal cycle, in a
                format this license accepts.
              </p>
              <Button
                nativeButton={false}
                render={<Link href={`/${userSlug}/courses`} />}
                size="sm"
                variant="outline"
              >
                Review your courses
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-body-sm text-text-secondary font-sans">
                No courses logged yet. Log your first course to start tracking
                progress toward this license&apos;s requirements.
              </p>
              <Button
                nativeButton={false}
                render={<Link href={`/${userSlug}/courses/new`} />}
                size="sm"
              >
                Log your first course
              </Button>
            </div>
          )}
        </>
      )}
    </Panel>
  )
}
