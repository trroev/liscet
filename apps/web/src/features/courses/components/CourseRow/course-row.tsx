import { Badge } from "@repo/ui/components/Badge"
import { Button } from "@repo/ui/components/Button"
import Link from "next/link"
import {
  formatCourseDate,
  formatCourseFormat,
  formatHours,
} from "../../lib/format"
import type { CourseCreditView, CourseView } from "../../lib/types"
import { CertificateDownload } from "../CertificateDownload"
import { RemoveCourseDialog } from "../RemoveCourseDialog"

export type CourseRowProps = {
  course: CourseView
  userSlug: string
}

type DetailProps = {
  label: string
  value: string
}

const Detail = ({ label, value }: DetailProps): React.JSX.Element => (
  <div className="space-y-1">
    <dt className="text-body-sm text-text-muted font-sans">{label}</dt>
    <dd className="text-body text-text-primary font-sans tabular-nums">
      {value}
    </dd>
  </div>
)

const CreditRow = ({
  credit,
}: {
  credit: CourseCreditView
}): React.JSX.Element => (
  <li className="border-border bg-surface-raised space-y-1 rounded-md border px-3 py-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-body-sm text-text-primary font-sans">
        {credit.licenseLabel}
        {credit.licenseNumber ? ` · #${credit.licenseNumber}` : ""}
      </span>
      <span className="text-body-sm text-text-secondary font-sans tabular-nums">
        {formatHours(credit.creditedHours)}
      </span>
    </div>
    {credit.creditedCategories.length > 0 ? (
      <p className="text-caption text-text-muted font-sans">
        {credit.creditedCategories.join(", ")}
      </p>
    ) : null}
  </li>
)

export const CourseRow = ({
  course,
  userSlug,
}: CourseRowProps): React.JSX.Element => {
  const titleId = `course-${course.id}-title`

  return (
    <section
      aria-labelledby={titleId}
      className="border-border bg-surface space-y-5 rounded-lg border p-5 sm:p-6"
    >
      <header className="flex flex-wrap-reverse items-end justify-between gap-x-4 gap-y-2">
        <div className="space-y-1">
          <h2
            className="font-display text-heading-md text-text-primary"
            id={titleId}
          >
            {course.title}
          </h2>
          {course.provider ? (
            <p className="text-body-sm text-text-muted font-sans">
              {course.provider}
            </p>
          ) : null}
        </div>
        <Badge variant="muted">{formatCourseFormat(course.format)}</Badge>
      </header>

      <dl className="grid grid-cols-2 gap-4">
        <Detail
          label="Completed"
          value={formatCourseDate(course.completedAt)}
        />
        <Detail label="Hours" value={formatHours(course.hours)} />
      </dl>

      {course.credits.length > 0 ? (
        <div className="space-y-2">
          <p className="text-body-sm text-text-muted font-sans">Credited to</p>
          <ul className="space-y-2">
            {course.credits.map((credit) => (
              <CreditRow credit={credit} key={credit.id} />
            ))}
          </ul>
        </div>
      ) : (
        <Badge variant="muted">Not yet credited</Badge>
      )}

      <div className="flex flex-wrap items-start gap-3">
        {course.hasCertificate ? (
          <CertificateDownload courseId={course.id} />
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          <RemoveCourseDialog courseId={course.id} courseTitle={course.title} />
          <Button
            nativeButton={false}
            render={<Link href={`/${userSlug}/courses/${course.id}/edit`} />}
            size="sm"
            variant="outline"
          >
            Edit
          </Button>
        </div>
      </div>
    </section>
  )
}
