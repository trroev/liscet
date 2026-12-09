/**
 * Formats a calendar date (stored as UTC midnight) like "Mar 1, 2027", in UTC
 * so it shows the same day in every timezone.
 */
export const formatCalendarDate = (value: Date | string): string =>
  new Date(value).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  })
