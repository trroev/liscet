import type { LicenseView } from "../../lib/types"

import { Badge } from "@repo/ui/components/Badge"

import { formatCalendarDate } from "~/lib/format-calendar-date"
import { formatLicenseLabel } from "~/lib/license-label"
import { renewalUrgency, statusBadge } from "../../lib/format"
import { EditLicenseDialog } from "../EditLicenseDialog"
import { RemoveLicenseDialog } from "../RemoveLicenseDialog"

export type LicenseCardProps = {
  license: LicenseView
  today: Date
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

export const LicenseCard = ({
  license,
  today,
}: LicenseCardProps): React.JSX.Element => {
  const status = statusBadge(license.status)
  const urgency = renewalUrgency(new Date(license.expiresAt), today)
  const titleId = `license-${license.id}-title`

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
            {formatLicenseLabel(license)}
          </h2>
          <p className="text-body-sm text-text-muted font-sans">
            License #{license.licenseNumber}
          </p>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </header>

      <dl className="grid grid-cols-2 gap-4">
        <Detail
          label="Issue date"
          value={formatCalendarDate(license.issuedAt)}
        />
        <Detail
          label="Renewal date"
          value={formatCalendarDate(license.expiresAt)}
        />
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge variant={urgency.variant}>{urgency.label}</Badge>
        <div className="flex items-center gap-2">
          <RemoveLicenseDialog license={license} />
          <EditLicenseDialog license={license} />
        </div>
      </div>
    </section>
  )
}
