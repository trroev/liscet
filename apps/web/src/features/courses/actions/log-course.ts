"use server"

import "server-only"

import type { LogCourseResult } from "../lib/types"

import { db } from "@repo/db/client"
import { logCourse as saveCourse } from "@repo/db/practitioner"

import { authedAction } from "~/lib/authed-action"
import {
  deleteCertificateBlob,
  uploadCertificateBlob,
} from "../lib/certificate-blob"
import { parseCourseFormData } from "../lib/parse-course-form-data"

export const logCourse = authedAction<FormData, LogCourseResult>(
  async ({ user, input: formData }) => {
    const parsed = parseCourseFormData(formData)
    if (parsed.status === "error") {
      return parsed
    }

    const certificate = parsed.certificate
      ? {
          blobPathname: (
            await uploadCertificateBlob({
              buffer: Buffer.from(await parsed.certificate.arrayBuffer()),
              contentType:
                parsed.certificate.type || "application/octet-stream",
            })
          ).pathname,
        }
      : undefined

    const course = await saveCourse({
      certificate,
      course: parsed.course,
      db,
      practitionerId: user.id,
    }).catch(async (error: unknown) => {
      if (certificate) {
        await deleteCertificateBlob({ pathname: certificate.blobPathname })
      }
      throw error
    })

    return { status: "success", data: { courseId: course.id } }
  },
)
