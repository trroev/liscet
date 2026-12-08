import type { LicenseWithPractitioner } from "@repo/db/notifications"
import type { Practitioner } from "@repo/db/types/Practitioner"
import type { ProgressSummary } from "@repo/rules-engine/types/ProgressSummary"
import type { Payload } from "payload"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { dispatchRenewalNotifications } from "./dispatch"

const {
  activeLicensesWithPractitioner,
  captureException,
  notificationLogged,
  sendEmail,
  summarizeLicenseFromRows,
} = vi.hoisted(() => ({
  activeLicensesWithPractitioner: vi.fn(),
  captureException: vi.fn(),
  notificationLogged: vi.fn(),
  sendEmail: vi.fn(),
  summarizeLicenseFromRows: vi.fn(),
}))

vi.mock("server-only", () => ({}))

vi.mock("@repo/emails/send", () => ({ sendEmail }))

vi.mock("@repo/emails/templates/RenewalReminder", () => ({
  RenewalReminder: () => null,
  renewalSubject: (days: number) => `Your license expires in ${days} days`,
}))

vi.mock("@repo/emails/templates/CategoryShortfall", () => ({
  CategoryShortfallEmail: () => null,
  categoryShortfallSubject: () => "Some required CE categories are still short",
}))

vi.mock("@repo/emails/templates/CoTelehealthReminder", () => ({
  CoTelehealthReminder: () => null,
  coTelehealthSubject: (days: number) =>
    `Your Colorado telehealth registration expires in ${days} days`,
}))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/evaluation", () => ({ summarizeLicenseFromRows }))

vi.mock("@repo/db/notifications", () => ({
  activeLicensesWithPractitioner,
  notificationLogged,
}))

vi.mock("@repo/db/practitioner", () => ({
  forPractitioner: () => ({ creditsForLicense: async () => [] }),
}))

vi.mock("@sentry/nextjs", () => ({ captureException }))

vi.mock("@repo/logger", () => {
  const chain = {
    error: vi.fn(),
    info: vi.fn(),
    withError: () => chain,
    withMetadata: () => chain,
  }
  return { createLogger: () => chain }
})

const NOW = new Date("2026-06-15T13:00:00Z")
const EXPIRES_IN_90D = new Date("2026-09-13T12:00:00Z")
const EXPIRES_IN_45D = new Date("2026-07-30T12:00:00Z")
const EXPIRES_IN_200D = new Date("2027-01-01T12:00:00Z")

const PAGE_SIZE = 100

const practitioner = (overrides: Partial<Practitioner> = {}): Practitioner => ({
  betterAuthId: "ba-1",
  createdAt: new Date("2025-01-01T00:00:00Z"),
  deletedAt: null,
  displayName: "Pat Practitioner",
  email: "pat@example.com",
  id: "user-1",
  imageUrl: null,
  slug: "pat",
  timezone: null,
  updatedAt: new Date("2025-01-01T00:00:00Z"),
  ...overrides,
})

const license = (
  overrides: Partial<LicenseWithPractitioner> = {}
): LicenseWithPractitioner => ({
  coTelehealthRegistrationExpiresAt: null,
  coTelehealthRegistrationIsRegistered: false,
  coTelehealthRegistrationRegistrationNumber: null,
  createdAt: new Date("2025-01-01T00:00:00Z"),
  expiresAt: EXPIRES_IN_90D,
  id: "lic-1",
  issuedAt: new Date("2024-01-01T00:00:00Z"),
  licenseNumber: "L-1",
  licenseType: "LCSW",
  practitioner: practitioner(),
  practitionerId: "user-1",
  reactivationDate: null,
  renewalCycleMonths: 24,
  state: "CA",
  status: "active",
  updatedAt: new Date("2025-01-01T00:00:00Z"),
  ...overrides,
})

const registeredLicense = (registration: {
  expiresAt?: Date
  isRegistered?: boolean
  registrationNumber?: string
}): LicenseWithPractitioner =>
  license({
    coTelehealthRegistrationExpiresAt: registration.expiresAt ?? null,
    coTelehealthRegistrationIsRegistered: registration.isRegistered ?? false,
    coTelehealthRegistrationRegistrationNumber:
      registration.registrationNumber ?? null,
  })

const summaryWith = (
  categoryProgress: ProgressSummary["categoryProgress"]
): ProgressSummary => ({ categoryProgress }) as ProgressSummary

type Logged = (notificationType: string) => boolean

/**
 * Serves `pages` of Active Licenses by offset and answers the idempotency
 * lookup with `isLogged`, keyed by notification type. Returns the Payload stub
 * that receives the log writes.
 */
const setup = ({
  create = vi.fn(),
  isLogged = () => false,
  pages,
}: {
  create?: ReturnType<typeof vi.fn>
  isLogged?: Logged
  pages: ReadonlyArray<ReadonlyArray<LicenseWithPractitioner>>
}): Payload => {
  activeLicensesWithPractitioner.mockImplementation(
    ({ offset }: { offset: number }) =>
      Promise.resolve(pages[offset / PAGE_SIZE] ?? [])
  )
  notificationLogged.mockImplementation(
    ({ notificationType }: { notificationType: string }) =>
      Promise.resolve(isLogged(notificationType))
  )
  return { create } as unknown as Payload
}

/** Renewal reminders report as already sent, isolating the shortfall warning. */
const onlyShortfallUnlogged =
  (shortfallLogged = false): Logged =>
  (type) =>
    type === "category-shortfall" ? shortfallLogged : true

/** Isolates the CO telehealth track from the renewal and shortfall tracks. */
const coTelehealth =
  ({ coLogged = false, renewalLogged = true } = {}): Logged =>
  (type) =>
    type.startsWith("co-telehealth") ? coLogged : renewalLogged

describe("dispatchRenewalNotifications", () => {
  beforeEach(() => {
    activeLicensesWithPractitioner.mockReset()
    notificationLogged.mockReset()
    captureException.mockReset()
    sendEmail.mockReset()
    sendEmail.mockResolvedValue({ data: { id: "email-default" }, error: null })
    summarizeLicenseFromRows.mockReset()
    summarizeLicenseFromRows.mockReturnValue(null)
  })

  it("sends and logs a due reminder that has not been sent", async () => {
    const create = vi.fn()
    const payload = setup({ create, pages: [[license()]] })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 1, skipped: 2 })
    expect(sendEmail).toHaveBeenCalledOnce()
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "notification-log",
        data: expect.objectContaining({
          license: "lic-1",
          notificationType: "renewal-90d",
          practitioner: "user-1",
        }),
      })
    )
  })

  it("skips a reminder already recorded in the log", async () => {
    const create = vi.fn()
    const payload = setup({
      create,
      isLogged: () => true,
      pages: [[license()]],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 0, skipped: 3 })
    expect(sendEmail).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it("skips a license outside every reminder window", async () => {
    const payload = setup({
      pages: [[license({ expiresAt: EXPIRES_IN_200D })]],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 0, skipped: 3 })
    expect(sendEmail).not.toHaveBeenCalled()
  })

  it("skips a soft-deleted practitioner", async () => {
    const payload = setup({
      pages: [
        [
          license({
            practitioner: practitioner({
              deletedAt: new Date("2026-01-01T00:00:00Z"),
            }),
          }),
        ],
      ],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 0, skipped: 3 })
    expect(sendEmail).not.toHaveBeenCalled()
  })

  it("processes every page without a full-table scan", async () => {
    const fullPage = Array.from({ length: PAGE_SIZE }, (_, index) =>
      license({ id: `lic-${index}` })
    )
    const payload = setup({
      pages: [fullPage, [license({ id: "lic-last" })]],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({
      failed: 0,
      scanned: PAGE_SIZE + 1,
      sent: PAGE_SIZE + 1,
      skipped: (PAGE_SIZE + 1) * 2,
    })
    expect(activeLicensesWithPractitioner).toHaveBeenCalledTimes(2)
  })

  it("isolates a single license failure and continues the batch", async () => {
    sendEmail
      .mockRejectedValueOnce(new Error("resend down"))
      .mockResolvedValueOnce({ data: { id: "email-2" }, error: null })

    const payload = setup({
      pages: [[license({ id: "lic-1" }), license({ id: "lic-2" })]],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 1, scanned: 2, sent: 1, skipped: 4 })
    expect(captureException).toHaveBeenCalledOnce()
  })

  it("treats a Resend error tuple as a failure and does not log it", async () => {
    sendEmail.mockResolvedValueOnce({
      data: null,
      error: { message: "API key is invalid", name: "validation_error" },
    })
    const create = vi.fn()
    const payload = setup({ create, pages: [[license()]] })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 1, scanned: 1, sent: 0, skipped: 2 })
    expect(create).not.toHaveBeenCalled()
    expect(captureException).toHaveBeenCalledOnce()
  })

  it("sends and logs a category shortfall inside the renewal window", async () => {
    summarizeLicenseFromRows.mockReturnValue(
      summaryWith([
        { category: "law-and-ethics", credited: 2, required: 6 },
        { category: "general", credited: 20, required: 20 },
      ])
    )
    const create = vi.fn()
    const payload = setup({
      create,
      isLogged: onlyShortfallUnlogged(),
      pages: [[license({ expiresAt: EXPIRES_IN_45D })]],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 1, skipped: 2 })
    expect(sendEmail).toHaveBeenCalledOnce()
    expect(notificationLogged).toHaveBeenCalledWith(
      expect.objectContaining({
        notificationType: "category-shortfall",
        sentForDate: "2026-06-15",
      })
    )
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "notification-log",
        data: expect.objectContaining({
          license: "lic-1",
          notificationType: "category-shortfall",
          practitioner: "user-1",
        }),
      })
    )
  })

  it("does not send a shortfall when every category is met", async () => {
    summarizeLicenseFromRows.mockReturnValue(
      summaryWith([{ category: "general", credited: 20, required: 20 }])
    )
    const create = vi.fn()
    const payload = setup({
      create,
      isLogged: onlyShortfallUnlogged(),
      pages: [[license({ expiresAt: EXPIRES_IN_45D })]],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 0, skipped: 3 })
    expect(sendEmail).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it("does not repeat a shortfall already logged for the day", async () => {
    summarizeLicenseFromRows.mockReturnValue(
      summaryWith([{ category: "law-and-ethics", credited: 2, required: 6 }])
    )
    const create = vi.fn()
    const payload = setup({
      create,
      isLogged: onlyShortfallUnlogged(true),
      pages: [[license({ expiresAt: EXPIRES_IN_45D })]],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 0, skipped: 3 })
    expect(sendEmail).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it("does not send a shortfall outside the 60-day window", async () => {
    summarizeLicenseFromRows.mockReturnValue(
      summaryWith([{ category: "law-and-ethics", credited: 2, required: 6 }])
    )
    const payload = setup({
      isLogged: onlyShortfallUnlogged(),
      pages: [[license({ expiresAt: EXPIRES_IN_90D })]],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 0, skipped: 3 })
    expect(sendEmail).not.toHaveBeenCalled()
    expect(summarizeLicenseFromRows).not.toHaveBeenCalled()
  })

  it("skips the shortfall when no rule set ships for the license", async () => {
    summarizeLicenseFromRows.mockReturnValue(null)
    const payload = setup({
      isLogged: onlyShortfallUnlogged(),
      pages: [[license({ expiresAt: EXPIRES_IN_45D })]],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 0, skipped: 3 })
    expect(sendEmail).not.toHaveBeenCalled()
  })

  it("sends and logs a CO telehealth reminder for a registered license in a window", async () => {
    const create = vi.fn()
    const payload = setup({
      create,
      isLogged: coTelehealth(),
      pages: [
        [
          registeredLicense({
            expiresAt: EXPIRES_IN_90D,
            isRegistered: true,
            registrationNumber: "CO-1",
          }),
        ],
      ],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 1, skipped: 2 })
    expect(sendEmail).toHaveBeenCalledOnce()
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "notification-log",
        data: expect.objectContaining({
          license: "lic-1",
          notificationType: "co-telehealth-90d",
          practitioner: "user-1",
        }),
      })
    )
  })

  it("sends the CO reminder independently of an already-sent renewal reminder", async () => {
    const create = vi.fn()
    const payload = setup({
      create,
      isLogged: coTelehealth({ renewalLogged: false }),
      pages: [
        [
          registeredLicense({
            expiresAt: EXPIRES_IN_90D,
            isRegistered: true,
          }),
        ],
      ],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 2, skipped: 1 })
    expect(sendEmail).toHaveBeenCalledTimes(2)
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ notificationType: "renewal-90d" }),
      })
    )
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          notificationType: "co-telehealth-90d",
        }),
      })
    )
  })

  it("does not send a CO reminder when the license is not registered", async () => {
    const create = vi.fn()
    const payload = setup({
      create,
      isLogged: coTelehealth(),
      pages: [
        [
          registeredLicense({
            expiresAt: EXPIRES_IN_90D,
            isRegistered: false,
          }),
        ],
      ],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 0, skipped: 3 })
    expect(sendEmail).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it("does not send a CO reminder when no CO expiry is set", async () => {
    const create = vi.fn()
    const payload = setup({
      create,
      isLogged: coTelehealth(),
      pages: [[registeredLicense({ isRegistered: true })]],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 0, skipped: 3 })
    expect(sendEmail).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it("does not repeat a CO reminder already recorded in the log", async () => {
    const create = vi.fn()
    const payload = setup({
      create,
      isLogged: coTelehealth({ coLogged: true }),
      pages: [
        [
          registeredLicense({
            expiresAt: EXPIRES_IN_90D,
            isRegistered: true,
          }),
        ],
      ],
    })

    const summary = await dispatchRenewalNotifications({ now: NOW, payload })

    expect(summary).toEqual({ failed: 0, scanned: 1, sent: 0, skipped: 3 })
    expect(sendEmail).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })
})
