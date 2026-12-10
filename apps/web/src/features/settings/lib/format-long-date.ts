const longDateFormatter = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
  year: "numeric",
})

/**
 * Formats a date like "January 8, 2027", in UTC so the server render and a
 * browser in any timezone show the same day.
 */
export const formatLongDate = (date: Date): string =>
  longDateFormatter.format(date)
