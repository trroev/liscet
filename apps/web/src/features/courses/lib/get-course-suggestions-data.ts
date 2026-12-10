import "server-only"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"
import type { CourseSuggestions } from "@repo/db/types/CourseSuggestions"

export const getCourseSuggestionsData = (
  practitionerId: string
): Promise<CourseSuggestions> =>
  forPractitioner({ db, practitionerId }).courseSuggestions()
