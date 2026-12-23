"use server"

import "server-only"

import type { CoursesData } from "../lib/types"

import { requireViewer } from "~/lib/queries/current-viewer"
import { getCoursesData } from "../lib/get-courses-data"

export const getCourses = async (): Promise<CoursesData> => {
  const { user } = await requireViewer({ onboarded: true })
  return getCoursesData(user.id)
}
