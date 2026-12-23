import type { Course } from "../types/Course"
import type { Database } from "../types/Database"

import { and, eq } from "drizzle-orm"

import { courses } from "../schema"
import { isUuid } from "./is-uuid"

export type DeletedCourse = Readonly<Pick<Course, "certificateBlobPathname">>

/**
 * Delete one of the Practitioner's Courses; its Course Credits cascade.
 * Returns the certificate pathname so the caller can delete the blob from the
 * private store, or `null` when the Practitioner holds no such Course.
 */
export const deleteCourse = async ({
  db,
  practitionerId,
  courseId,
}: Readonly<{
  db: Database
  practitionerId: string
  courseId: string
}>): Promise<DeletedCourse | null> => {
  if (!isUuid(courseId)) {
    return null
  }
  const [deleted] = await db
    .delete(courses)
    .where(
      and(eq(courses.id, courseId), eq(courses.practitionerId, practitionerId)),
    )
    .returning({ certificateBlobPathname: courses.certificateBlobPathname })
  return deleted ?? null
}
