import * as Sentry from "@sentry/nextjs"

export function captureException(exception: unknown): string {
  // Under a plain `tsx` script (raw Node ESM, not the Next runtime) the SDK is
  // never initialized, so its methods are absent. Telemetry is fire-and-forget:
  // no-op rather than crash the operation being instrumented.
  if (typeof Sentry.captureException !== "function") {
    return ""
  }
  return Sentry.captureException(exception)
}

type LicenseContext = {
  readonly state: string
  readonly licenseType: string
}

type ScopeSentryArgs = {
  readonly practitionerId?: string | null
  readonly license?: LicenseContext | null
}

export function scopeSentry({
  practitionerId,
  license,
}: ScopeSentryArgs): void {
  if (practitionerId !== undefined && typeof Sentry.setUser === "function") {
    Sentry.setUser(practitionerId === null ? null : { id: practitionerId })
  }
  if (license !== undefined && typeof Sentry.setContext === "function") {
    Sentry.setContext(
      "license",
      license === null
        ? null
        : { licenseType: license.licenseType, state: license.state },
    )
  }
}
