import "server-only"

import type { CoursesData } from "./types"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"

import { groupCreditsByCourse } from "~/lib/group-credits-by-course"
import { toCourseView } from "./to-course-view"

export const getCoursesData = async (
  practitionerId: string,
): Promise<CoursesData> => {
  const data = forPractitioner({ db, practitionerId })

  const courses = await data.courses()
  const credits = await data.creditsForCourses(
    courses.map((course) => course.id),
  )

  const creditsByCourse = groupCreditsByCourse(credits)

  return {
    courses: courses.map((course) =>
      toCourseView({
        course,
        credits: creditsByCourse.get(course.id) ?? [],
      }),
    ),
  }
}
