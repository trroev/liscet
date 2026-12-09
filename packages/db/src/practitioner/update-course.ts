import { and, eq } from "drizzle-orm"
import { recreditCourse } from "../evaluation/recredit"
import { courses } from "../schema"
import type { Database } from "../types/Database"
import { isUuid } from "./is-uuid"
import type { NewCourse } from "./log-course"

/** What an edit does to the Course's certificate. */
export type CertificateChange =
  | Readonly<{ action: "keep" }>
  | Readonly<{ action: "remove" }>
  | Readonly<{
      action: "replace"
      /** The new certificate, already uploaded to the private Blob store. */
      blobPathname: string
    }>

export type UpdateCourseResult =
  | Readonly<{
      status: "ok"
      /** The certificate the edit replaced or removed, for the caller to delete from the private store. */
      staleCertificateBlobPathname: string | null
    }>
  | Readonly<{ status: "not-found" }>

const nextCertificatePathname = ({
  certificate,
  current,
}: Readonly<{
  certificate: CertificateChange
  current: string | null
}>): string | null => {
  if (certificate.action === "replace") {
    return certificate.blobPathname
  }
  return certificate.action === "keep" ? current : null
}

type UpdateCourseArgs = Readonly<{
  db: Database
  practitionerId: string
  courseId: string
  course: NewCourse
  certificate: CertificateChange
}>

/**
 * Edit one of the Practitioner's Courses and re-credit it to their Active
 * Licenses, in one transaction. If evaluation fails, nothing is saved and the
 * error is rethrown.
 */
export const updateCourse = ({
  db,
  practitionerId,
  courseId,
  course: { subjectCategories, ...course },
  certificate,
}: UpdateCourseArgs): Promise<UpdateCourseResult> => {
  if (!isUuid(courseId)) {
    return Promise.resolve({ status: "not-found" })
  }
  return db.transaction(async (tx) => {
    const ownCourse = and(
      eq(courses.id, courseId),
      eq(courses.practitionerId, practitionerId)
    )
    const [existing] = await tx
      .select({ certificateBlobPathname: courses.certificateBlobPathname })
      .from(courses)
      .where(ownCourse)
      .for("update")
    if (existing === undefined) {
      return { status: "not-found" }
    }
    const certificateBlobPathname = nextCertificatePathname({
      certificate,
      current: existing.certificateBlobPathname,
    })
    await tx
      .update(courses)
      .set({
        ...course,
        certificateBlobPathname,
        subjectCategories: [...subjectCategories],
        updatedAt: new Date(),
      })
      .where(ownCourse)
    await recreditCourse({ courseId, tx })
    return {
      staleCertificateBlobPathname:
        existing.certificateBlobPathname === certificateBlobPathname
          ? null
          : existing.certificateBlobPathname,
      status: "ok",
    }
  })
}
