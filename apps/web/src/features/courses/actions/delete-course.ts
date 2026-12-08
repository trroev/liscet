"use server"

import "server-only"

import { db } from "@repo/db/client"
import { deleteCourse as deleteCourseRow } from "@repo/db/practitioner"
import type { ActionResult } from "~/lib/action-result"
import { authedAction } from "~/lib/authed-action"
import { deleteCertificateBlob } from "../lib/certificate-blob"

/**
 * Delete one of the signed-in Practitioner's Courses, its Course Credits with
 * it, then its certificate from the private Blob store.
 */
export const deleteCourse = authedAction<string, ActionResult>(
  async ({ user, input: courseId }) => {
    const deleted = await deleteCourseRow({
      courseId,
      db,
      practitionerId: user.id,
    })
    if (deleted === null) {
      return { message: "Course not found.", status: "error" }
    }
    if (deleted.certificateBlobPathname !== null) {
      await deleteCertificateBlob({ pathname: deleted.certificateBlobPathname })
    }
    return { data: undefined, status: "success" }
  }
)
