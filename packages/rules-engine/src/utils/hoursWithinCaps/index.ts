import type { CourseCreditResult } from "@repo/rules-engine/types/CourseCreditResult"
import {
  roundHours,
  sumCreditedHours,
} from "@repo/rules-engine/utils/sumCreditedHours"

export type HourCap = {
  readonly limitHours: number
  readonly covers: (credit: CourseCreditResult) => boolean
}

type HoursWithinCapsArgs = {
  readonly credits: ReadonlyArray<CourseCreditResult>
  readonly caps: ReadonlyArray<HourCap>
}

export function hoursWithinCaps({
  credits,
  caps,
}: HoursWithinCapsArgs): number {
  const [cap, ...otherCaps] = caps
  if (cap === undefined) {
    return sumCreditedHours(credits)
  }

  const hoursIgnoringCap = hoursWithinCaps({ credits, caps: otherCaps })
  const hoursOutsideCap = hoursWithinCaps({
    credits: credits.filter((credit) => !cap.covers(credit)),
    caps: otherCaps,
  })
  return Math.min(
    hoursIgnoringCap,
    roundHours(cap.limitHours + hoursOutsideCap)
  )
}
