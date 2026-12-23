"use server"

import "server-only"

import type { ActionResult } from "~/lib/action-result"

import { sendEmail } from "@repo/emails/send"
import { DataExportEmail } from "@repo/emails/templates/DataExportEmail"
import { env as appEnv } from "@repo/env/app"
import { env as blobEnv } from "@repo/env/blob"
import { put } from "@vercel/blob"

import { authedAction } from "~/lib/authed-action"
import { buildDataExport } from "../lib/build-data-export"
import {
  EXPORT_LINK_TTL_MS,
  practitionerDataExportPathname,
} from "../lib/data-export-storage"
import { signExportToken } from "../lib/export-token"

export type RequestDataExportResult = ActionResult<void>

/**
 * Build the Practitioner's data export, store it privately and email a
 * download link. The link expiry is taken before the upload so the blob's
 * `uploadedAt` plus the TTL never falls before it, which lets
 * `expireDataExports` delete by upload time without breaking a live link.
 */
export const requestDataExport = authedAction<void, RequestDataExportResult>(
  async ({ user }) => {
    const dataExport = await buildDataExport({ practitioner: user })
    const expiresAt = Date.now() + EXPORT_LINK_TTL_MS

    const blob = await put(
      practitionerDataExportPathname({ practitionerId: user.id }),
      JSON.stringify(dataExport, null, 2),
      {
        access: "private",
        addRandomSuffix: true,
        contentType: "application/json",
        token: blobEnv.BLOB_PRIVATE_READ_WRITE_TOKEN,
      },
    )

    const token = signExportToken({ expiresAt, pathname: blob.pathname })
    const downloadUrl = new URL("/api/data-export", appEnv.BASE_URL)
    downloadUrl.searchParams.set("token", token)

    await sendEmail({
      react: DataExportEmail({
        downloadUrl: downloadUrl.toString(),
        expiresAt: new Date(expiresAt),
      }),
      subject: "Your Liscet data export",
      to: user.email,
    })

    return { status: "success", data: undefined }
  },
)
