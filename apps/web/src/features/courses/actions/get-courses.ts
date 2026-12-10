"use server"

import "server-only"

import { requireViewer } from "~/lib/queries/current-viewer"
import { getCoursesData } from "../lib/get-courses-data"
import type { CoursesData } from "../lib/types"

export const getCourses = async (): Promise<CoursesData> => {
  const { user } = await requireViewer({ onboarded: true })
  return getCoursesData(user.id)
}
