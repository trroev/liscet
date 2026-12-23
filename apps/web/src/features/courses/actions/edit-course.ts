"use server"

import "server-only"

import type { CertificateChange } from "@repo/db/practitioner"
import type { EditCourseResult } from "../lib/types"

import { db } from "@repo/db/client"
import { updateCourse } from "@repo/db/practitioner"

import { authedAction } from "~/lib/authed-action"
import {
  deleteCertificateBlob,
  uploadCertificateBlob,
} from "../lib/certificate-blob"
import { deleteStaleCertificate } from "../lib/delete-stale-certificate"
import { parseCourseFormData } from "../lib/parse-course-form-data"

const certificateChange = ({
  isRemoving,
  uploadedPathname,
}: Readonly<{
  isRemoving: boolean
  uploadedPathname: string | null
}>): CertificateChange => {
  if (uploadedPathname !== null) {
    return { action: "replace", blobPathname: uploadedPathname }
  }
  return isRemoving ? { action: "remove" } : { action: "keep" }
}

/**
 * Edit one of the signed-in Practitioner's Courses and re-credit it. A new
 * certificate replaces the old one, `removeCertificate` detaches it, and
 * otherwise it is kept. The old blob is deleted only once the edit commits;
 * an uploaded blob is deleted again if the edit does not.
 */
export const editCourse = authedAction<FormData, EditCourseResult>(
  async ({ user, input: formData }) => {
    const parsed = parseCourseFormData(formData)
    if (parsed.status === "error") {
      return parsed
    }
    const courseId = String(formData.get("courseId") ?? "")

    const uploadedPathname = parsed.certificate
      ? (
          await uploadCertificateBlob({
            buffer: Buffer.from(await parsed.certificate.arrayBuffer()),
            contentType: parsed.certificate.type || "application/octet-stream",
          })
        ).pathname
      : null
    const certificate = certificateChange({
      isRemoving: formData.get("removeCertificate") === "true",
      uploadedPathname,
    })
    const discardUpload = async (): Promise<void> => {
      if (uploadedPathname !== null) {
        await deleteCertificateBlob({ pathname: uploadedPathname })
      }
    }

    const result = await updateCourse({
      certificate,
      course: parsed.course,
      courseId,
      db,
      practitionerId: user.id,
    }).catch(async (error: unknown) => {
      await discardUpload()
      throw error
    })
    if (result.status === "not-found") {
      await discardUpload()
      return {
        code: "NOT_FOUND",
        message: "Course not found.",
        status: "error",
      }
    }
    if (result.staleCertificateBlobPathname !== null) {
      await deleteStaleCertificate(result.staleCertificateBlobPathname)
    }
    return { data: { courseId }, status: "success" }
  },
)
