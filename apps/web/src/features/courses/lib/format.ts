import type { Course } from "@repo/db/types/Course"

import { TZDate } from "@date-fns/tz"
import { format as formatDate } from "date-fns/format"

import { COURSE_FORMAT_LABELS } from "~/lib/course-format"

export const formatCourseDate = (iso: string): string =>
  formatDate(new TZDate(iso, "UTC"), "MMM d, yyyy")

export const formatHours = (hours: number): string =>
  `${hours} ${hours === 1 ? "hour" : "hours"}`

export const formatCourseFormat = (format: Course["format"]): string =>
  COURSE_FORMAT_LABELS[format]
