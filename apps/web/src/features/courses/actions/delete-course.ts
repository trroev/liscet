"use server"

import "server-only"

import type { ActionResult } from "~/lib/action-result"

import { db } from "@repo/db/client"
import { deleteCourse as deleteCourseRow } from "@repo/db/practitioner"

import { authedAction } from "~/lib/authed-action"
import { deleteStaleCertificate } from "../lib/delete-stale-certificate"

/**
 * Delete one of the signed-in Practitioner's Courses, its Course Credits with
 * it, then its certificate from the private Blob store. The Course is already
 * gone when the blob delete runs, so a blob failure is reported, not returned:
 * the orphaned blob is unreachable, and the Practitioner's delete succeeded.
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
      await deleteStaleCertificate(deleted.certificateBlobPathname)
    }
    return { data: undefined, status: "success" }
  },
)
