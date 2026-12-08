import { recreditCourse } from "../evaluation/recredit"
import { courses, coursesTexts, media } from "../schema"
import type { Course } from "../types/Course"
import type { Database } from "../types/Database"

export type NewCourse = Readonly<{
  title: string
  provider: string | null
  completedAt: Date
  hours: number
  format: Course["format"]
  subjectCategories: ReadonlyArray<string>
}>

type LogCourseArgs = Readonly<{
  db: Database
  practitionerId: string
  course: NewCourse
  /** The certificate already uploaded to the private Blob store. */
  certificate?: Readonly<{ blobPathname: string }>
}>

/**
 * Log a Course for a Practitioner and credit it to their Active Licenses, in
 * one transaction. If evaluation fails, nothing is saved and the error is
 * rethrown.
 */
export const logCourse = ({
  db,
  practitionerId,
  course: { subjectCategories, ...course },
  certificate,
}: LogCourseArgs): Promise<Course> =>
  db.transaction(async (tx) => {
    const [certificateRow] = certificate
      ? await tx
          .insert(media)
          .values({
            alt: `${course.title} certificate`,
            blobPathname: certificate.blobPathname,
          })
          .returning({ id: media.id })
      : []
    const [saved] = await tx
      .insert(courses)
      .values({
        ...course,
        certificateId: certificateRow?.id ?? null,
        practitionerId,
        source: "manual",
      })
      .returning()
    if (saved === undefined) {
      throw new Error("Course insert returned no row")
    }
    if (subjectCategories.length > 0) {
      await tx.insert(coursesTexts).values(
        subjectCategories.map((text, order) => ({
          order: order + 1,
          parentId: saved.id,
          path: "subjectCategories",
          text,
        }))
      )
    }
    await recreditCourse({ courseId: saved.id, tx })
    return { ...saved, subjectCategories: [...subjectCategories] }
  })
