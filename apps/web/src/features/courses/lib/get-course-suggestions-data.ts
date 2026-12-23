import "server-only"

import type { CourseSuggestions } from "@repo/db/types/CourseSuggestions"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"

export const getCourseSuggestionsData = (
  practitionerId: string,
): Promise<CourseSuggestions> =>
  forPractitioner({ db, practitionerId }).courseSuggestions()
