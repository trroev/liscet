"use server"

import "server-only"

import { requireViewer } from "~/lib/queries/current-viewer"
import { getCoursesData } from "../lib/get-courses-data"
import type { CoursesData } from "../lib/types"

/**
 * Server action used as the TanStack Query `queryFn` for client-side
 * revalidation of the courses screen after a delete. Re-resolves the viewer so
 * the action is self-securing.
 */
export const getCourses = async (): Promise<CoursesData> => {
  const { user } = await requireViewer({ onboarded: true })
  return getCoursesData(user.id)
}
