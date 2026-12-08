import "server-only"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"
import type { CourseSuggestions } from "@repo/db/types/CourseSuggestions"

/**
 * Read the Provider and title suggestions for logging a Course, from the
 * Practitioner's own past Courses only. Ownership is enforced by
 * `forPractitioner`.
 */
export const getCourseSuggestionsData = (
  practitionerId: string
): Promise<CourseSuggestions> =>
  forPractitioner({ db, practitionerId }).courseSuggestions()
