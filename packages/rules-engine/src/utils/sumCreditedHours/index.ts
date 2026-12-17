import type { CourseCreditResult } from "@repo/rules-engine/types/CourseCreditResult"

const DECIMAL_PLACES = 6

export const roundHours = (hours: number): number =>
  Number(hours.toFixed(DECIMAL_PLACES))

export const sumCreditedHours = (
  credits: ReadonlyArray<CourseCreditResult>
): number =>
  roundHours(credits.reduce((sum, credit) => sum + credit.creditedHours, 0))
