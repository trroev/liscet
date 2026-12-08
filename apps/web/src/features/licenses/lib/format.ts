import type { License } from "@repo/db/types/License"
import { match } from "ts-pattern"

const MS_PER_DAY = 86_400_000
const DUE_SOON_DAYS = 60

export type StatusBadge = {
  label: string
  variant: "success" | "warning" | "destructive"
}

export type RenewalUrgency = {
  label: string
  variant: "info" | "warning" | "destructive"
}

export const formatLicenseDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  })

export const toDateInputValue = (iso: string): string =>
  new Date(iso).toISOString().slice(0, 10)

export const statusBadge = (status: License["status"]): StatusBadge =>
  match(status)
    .with("active", () => ({ label: "Active", variant: "success" }) as const)
    .with("lapsed", () => ({ label: "Lapsed", variant: "warning" }) as const)
    .with(
      "suspended",
      () => ({ label: "Suspended", variant: "warning" }) as const
    )
    .with(
      "revoked",
      () => ({ label: "Revoked", variant: "destructive" }) as const
    )
    .exhaustive()

export const renewalUrgency = (renewsAt: Date, today: Date): RenewalUrgency => {
  const days = Math.floor((renewsAt.getTime() - today.getTime()) / MS_PER_DAY)
  if (days < 0) {
    return { label: "Overdue", variant: "destructive" }
  }
  if (days === 0) {
    return { label: "Due today", variant: "warning" }
  }
  if (days <= DUE_SOON_DAYS) {
    return {
      label: `Due in ${days} ${days === 1 ? "day" : "days"}`,
      variant: "warning",
    }
  }
  return { label: "On track", variant: "info" }
}
