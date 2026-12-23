"use server"

import "server-only"

import type { CertificateUrlResult } from "../lib/types"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"
import { match } from "ts-pattern"

import { authedAction } from "~/lib/authed-action"
import { presignCertificateUrl } from "../lib/certificate-blob"
import { certificateKind } from "../lib/certificate-upload"

export const getCertificateUrl = authedAction<string, CertificateUrlResult>(
  async ({ user, input: courseId }) => {
    const certificate = await forPractitioner({
      db,
      practitionerId: user.id,
    }).certificateFor(courseId)

    return await match(certificate)
      .with({ status: "ok" }, async ({ blobPathname }) => {
        const url = await presignCertificateUrl({ pathname: blobPathname })
        return {
          data: { kind: certificateKind(blobPathname), url },
          status: "success",
        } as const
      })
      .with(
        { status: "no-certificate" },
        () =>
          ({
            message: "This course has no certificate.",
            status: "error",
          }) as const,
      )
      .with(
        { status: "not-found" },
        () => ({ message: "Certificate not found.", status: "error" }) as const,
      )
      .exhaustive()
  },
)
