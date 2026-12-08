import "server-only"

import { db } from "@repo/db/client"
import { summarizeLicenseFromRows } from "@repo/db/evaluation"
import type { LicenseWithPractitioner } from "@repo/db/notifications"
import {
  activeLicensesWithPractitioner,
  notificationLogged,
} from "@repo/db/notifications"
import { forPractitioner } from "@repo/db/practitioner"
import type { Practitioner } from "@repo/db/types/Practitioner"
import { sendEmail } from "@repo/emails/send"
import {
  CategoryShortfallEmail,
  categoryShortfallSubject,
} from "@repo/emails/templates/CategoryShortfall"
import {
  CoTelehealthReminder,
  coTelehealthSubject,
} from "@repo/emails/templates/CoTelehealthReminder"
import {
  RenewalReminder,
  renewalSubject,
} from "@repo/emails/templates/RenewalReminder"
import { createLogger } from "@repo/logger"
import { coTelehealthNotificationType } from "@repo/utils/coTelehealthThreshold"
import { daysUntilExpiry } from "@repo/utils/daysUntilExpiry"
import {
  activeRenewalThreshold,
  renewalNotificationType,
} from "@repo/utils/renewalThreshold"
import { stateToTimezone } from "@repo/utils/stateToTimezone"
import { captureException } from "@sentry/nextjs"
import type { Payload } from "payload"

const SHORTFALL_WINDOW_DAYS = 60 as const

const PAGE_SIZE = 100 as const

type DispatchSummary = {
  readonly failed: number
  readonly scanned: number
  readonly sent: number
  readonly skipped: number
}

type DispatchInput = {
  readonly now: Date
  readonly payload: Payload
}

type ProcessInput = {
  readonly license: LicenseWithPractitioner
  readonly now: Date
  readonly payload: Payload
}

const log = createLogger({ name: "cron.notifications" })

const calendarDateInTimezone = (now: Date, timezone: string): string =>
  new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: timezone,
    year: "numeric",
  }).format(now)

const resolvePractitioner = (
  license: LicenseWithPractitioner
): Practitioner | null =>
  license.practitioner.deletedAt ? null : license.practitioner

const processRenewal = async ({
  license,
  now,
  payload,
}: ProcessInput): Promise<"sent" | "skipped"> => {
  const practitioner = resolvePractitioner(license)

  if (practitioner === null) {
    return "skipped"
  }

  const timezone = stateToTimezone(license.state)
  const daysRemaining = daysUntilExpiry({
    expiresAt: license.expiresAt,
    now,
    timezone,
  })

  const threshold = activeRenewalThreshold(daysRemaining)
  if (threshold === null) {
    return "skipped"
  }

  const notificationType = renewalNotificationType(threshold)

  const alreadyLogged = await notificationLogged({
    db,
    licenseId: license.id,
    notificationType,
    practitionerId: practitioner.id,
  })

  if (alreadyLogged) {
    return "skipped"
  }

  const { error } = await sendEmail({
    react: (
      <RenewalReminder
        daysRemaining={daysRemaining}
        expiresAt={license.expiresAt}
        licenseNumber={license.licenseNumber}
        licenseType={license.licenseType}
        notificationType={notificationType}
        practitionerName={practitioner.displayName ?? "there"}
        state={license.state}
      />
    ),
    subject: renewalSubject(daysRemaining),
    to: practitioner.email,
  })

  // Resend signals failures in the returned tuple, not by throwing. Re-throw so
  // the license counts as failed and is not logged, keeping it eligible for the
  // next run rather than silently suppressed.
  if (error) {
    throw new Error(`Resend rejected the renewal email: ${error.message}`)
  }

  await payload.create({
    collection: "notification-log",
    data: {
      license: license.id,
      notificationType,
      practitioner: practitioner.id,
      sentAt: now.toISOString(),
      sentForDate: calendarDateInTimezone(now, timezone),
    },
    overrideAccess: true,
  })

  log
    .withMetadata({ daysRemaining, licenseId: license.id, notificationType })
    .info("sent renewal notification")

  return "sent"
}

// Secondary to the renewal reminder: runs after it, on its own daily
// idempotency key, so a practitioner inside the renewal window who is also
// short on a required category hears about both.
const processShortfall = async ({
  license,
  now,
  payload,
}: ProcessInput): Promise<"sent" | "skipped"> => {
  const practitioner = resolvePractitioner(license)

  if (practitioner === null) {
    return "skipped"
  }

  const timezone = stateToTimezone(license.state)
  const daysRemaining = daysUntilExpiry({
    expiresAt: license.expiresAt,
    now,
    timezone,
  })

  if (daysRemaining > SHORTFALL_WINDOW_DAYS) {
    return "skipped"
  }

  const creditRows = await forPractitioner({
    db,
    practitionerId: practitioner.id,
  }).creditsForLicense(license.id)

  const summary = summarizeLicenseFromRows({ creditRows, license, today: now })
  if (summary === null) {
    return "skipped"
  }

  const shortfalls = summary.categoryProgress.filter(
    (category) => category.credited < category.required
  )
  if (shortfalls.length === 0) {
    return "skipped"
  }

  const sentForDate = calendarDateInTimezone(now, timezone)

  // The `category-shortfall` key also filters on `sentForDate`, so the warning
  // resets daily — unlike renewal reminders, which fire once per threshold.
  const alreadyLogged = await notificationLogged({
    db,
    licenseId: license.id,
    notificationType: "category-shortfall",
    practitionerId: practitioner.id,
    sentForDate,
  })

  if (alreadyLogged) {
    return "skipped"
  }

  const { error } = await sendEmail({
    react: (
      <CategoryShortfallEmail
        licenseType={license.licenseType}
        practitionerName={practitioner.displayName ?? "there"}
        renewalDate={license.expiresAt.toISOString()}
        shortfalls={shortfalls.map((category) => ({
          category: category.category,
          credited: category.credited,
          required: category.required,
        }))}
        state={license.state}
      />
    ),
    subject: categoryShortfallSubject(),
    to: practitioner.email,
  })

  if (error) {
    throw new Error(
      `Resend rejected the category shortfall email: ${error.message}`
    )
  }

  await payload.create({
    collection: "notification-log",
    data: {
      license: license.id,
      notificationType: "category-shortfall",
      practitioner: practitioner.id,
      sentAt: now.toISOString(),
      sentForDate,
    },
    overrideAccess: true,
  })

  log
    .withMetadata({ licenseId: license.id, shortfalls: shortfalls.length })
    .info("sent category shortfall notification")

  return "sent"
}

// A second, independent reminder track for the out-of-state telehealth-into-CO
// registration expiry (C.R.S. § 12-30-124). It mirrors processRenewal's
// once-per-threshold idempotency but reads its own date and notification types,
// so a lapsing registration never suppresses a license-renewal reminder.
const processCoTelehealth = async ({
  license,
  now,
  payload,
}: ProcessInput): Promise<"sent" | "skipped"> => {
  const practitioner = resolvePractitioner(license)

  if (practitioner === null) {
    return "skipped"
  }

  const registrationExpiresAt = license.coTelehealthRegistrationExpiresAt
  if (
    license.coTelehealthRegistrationIsRegistered !== true ||
    registrationExpiresAt === null
  ) {
    return "skipped"
  }

  const timezone = stateToTimezone(license.state)
  const daysRemaining = daysUntilExpiry({
    expiresAt: registrationExpiresAt,
    now,
    timezone,
  })

  const threshold = activeRenewalThreshold(daysRemaining)
  if (threshold === null) {
    return "skipped"
  }

  const notificationType = coTelehealthNotificationType(threshold)

  const alreadyLogged = await notificationLogged({
    db,
    licenseId: license.id,
    notificationType,
    practitionerId: practitioner.id,
  })

  if (alreadyLogged) {
    return "skipped"
  }

  const { error } = await sendEmail({
    react: (
      <CoTelehealthReminder
        daysRemaining={daysRemaining}
        expiresAt={registrationExpiresAt}
        licenseType={license.licenseType}
        notificationType={notificationType}
        practitionerName={practitioner.displayName ?? "there"}
        registrationNumber={
          license.coTelehealthRegistrationRegistrationNumber ?? undefined
        }
        state={license.state}
      />
    ),
    subject: coTelehealthSubject(daysRemaining),
    to: practitioner.email,
  })

  if (error) {
    throw new Error(
      `Resend rejected the CO telehealth reminder email: ${error.message}`
    )
  }

  await payload.create({
    collection: "notification-log",
    data: {
      license: license.id,
      notificationType,
      practitioner: practitioner.id,
      sentAt: now.toISOString(),
      sentForDate: calendarDateInTimezone(now, timezone),
    },
    overrideAccess: true,
  })

  log
    .withMetadata({ daysRemaining, licenseId: license.id, notificationType })
    .info("sent CO telehealth reminder notification")

  return "sent"
}

const dispatchRenewalNotifications = async ({
  now,
  payload,
}: DispatchInput): Promise<DispatchSummary> => {
  const summary = { failed: 0, scanned: 0, sent: 0, skipped: 0 }
  let offset = 0
  let hasNextPage = true

  while (hasNextPage) {
    const page = await activeLicensesWithPractitioner({
      db,
      limit: PAGE_SIZE,
      offset,
    })

    for (const license of page) {
      summary.scanned += 1

      for (const process of [
        processRenewal,
        processShortfall,
        processCoTelehealth,
      ]) {
        try {
          const outcome = await process({ license, now, payload })
          summary[outcome] += 1
        } catch (error) {
          summary.failed += 1
          log
            .withError(error)
            .withMetadata({ licenseId: license.id })
            .error("failed to process license for notification")
          captureException(error)
        }
      }
    }

    hasNextPage = page.length === PAGE_SIZE
    offset += PAGE_SIZE
  }

  return summary
}

export type { DispatchSummary }
export { dispatchRenewalNotifications }
