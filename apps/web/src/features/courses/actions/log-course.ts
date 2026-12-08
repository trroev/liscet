"use server"

import "server-only"

import { db } from "@repo/db/client"
import { logCourse as saveCourse } from "@repo/db/practitioner"
import { authedAction } from "~/lib/authed-action"
import {
  deleteCertificateBlob,
  uploadCertificateBlob,
} from "../lib/certificate-blob"
import { certificateFileSchema } from "../lib/certificate-upload"
import { logCourseSchema } from "../lib/schema"
import type { LogCourseResult } from "../lib/types"

export const logCourse = authedAction<FormData, LogCourseResult>(
  async ({ user, input: formData }) => {
    const providerEntry = formData.get("provider")
    const parsed = logCourseSchema.safeParse({
      completedAt: formData.get("completedAt"),
      format: formData.get("format"),
      hours: formData.get("hours"),
      provider: providerEntry ? String(providerEntry) : "",
      subjectCategories: formData.getAll("subjectCategories").map(String),
      title: formData.get("title"),
    })
    if (!parsed.success) {
      return {
        status: "error",
        message:
          parsed.error.issues[0]?.message ?? "Check the form for errors.",
      }
    }
    const values = parsed.data

    let certificate: { blobPathname: string } | undefined
    const certificateEntry = formData.get("certificate")
    if (certificateEntry instanceof File && certificateEntry.size > 0) {
      const parsedFile = certificateFileSchema.safeParse(certificateEntry)
      if (!parsedFile.success) {
        return {
          status: "error",
          message:
            parsedFile.error.issues[0]?.message ??
            "Upload a valid certificate file.",
        }
      }

      const file = parsedFile.data
      const { pathname } = await uploadCertificateBlob({
        buffer: Buffer.from(await file.arrayBuffer()),
        contentType: file.type || "application/octet-stream",
        filename: file.name || "certificate",
      })
      certificate = { blobPathname: pathname }
    }

    const course = await saveCourse({
      certificate,
      course: {
        completedAt: new Date(values.completedAt),
        format: values.format,
        hours: values.hours,
        provider: values.provider || null,
        subjectCategories: values.subjectCategories,
        title: values.title,
      },
      db,
      practitionerId: user.id,
    }).catch(async (error: unknown) => {
      if (certificate) {
        await deleteCertificateBlob({ pathname: certificate.blobPathname })
      }
      throw error
    })

    return { status: "success", data: { courseId: course.id } }
  }
)
