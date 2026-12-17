import { recreditCourse } from "../evaluation/recredit"
import { courses } from "../schema"
import type { Course } from "../types/Course"
import type { Database } from "../types/Database"

export type NewCourse = Readonly<{
  title: string
  provider: string | null
  approvingBody: Course["approvingBody"]
  completedAt: Date
  hours: number
  format: Course["format"]
  subjectCategories: ReadonlyArray<string>
}>

type LogCourseArgs = Readonly<{
  db: Database
  practitionerId: string
  course: NewCourse
  certificate?: Readonly<{ blobPathname: string }>
}>

export const logCourse = ({
  db,
  practitionerId,
  course: { subjectCategories, ...course },
  certificate,
}: LogCourseArgs): Promise<Course> =>
  db.transaction(async (tx) => {
    const [saved] = await tx
      .insert(courses)
      .values({
        ...course,
        subjectCategories: [...subjectCategories],
        certificateBlobPathname: certificate?.blobPathname ?? null,
        practitionerId,
      })
      .returning()
    if (saved === undefined) {
      throw new Error("Course insert returned no row")
    }
    await recreditCourse({ courseId: saved.id, tx })
    return saved
  })
