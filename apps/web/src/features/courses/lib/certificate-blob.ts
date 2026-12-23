import "server-only"

import { randomUUID } from "node:crypto"
import { env } from "@repo/env/blob"
import { del, issueSignedToken, presignUrl, put } from "@vercel/blob"

import { certificatePathname } from "./certificate-upload"

export const uploadCertificateBlob = async ({
  buffer,
  contentType,
}: {
  readonly buffer: Buffer
  readonly contentType: string
}): Promise<{ pathname: string }> => {
  const { pathname } = await put(
    certificatePathname({ contentType, id: randomUUID() }),
    buffer,
    {
      access: "private",
      addRandomSuffix: false,
      contentType,
      token: env.BLOB_PRIVATE_READ_WRITE_TOKEN,
    },
  )
  return { pathname }
}

export const deleteCertificateBlob = async ({
  pathname,
}: {
  readonly pathname: string
}): Promise<void> => {
  await del(pathname, { token: env.BLOB_PRIVATE_READ_WRITE_TOKEN })
}

export const presignCertificateUrl = async ({
  pathname,
}: {
  readonly pathname: string
}): Promise<string> => {
  const validUntil = Date.now() + env.BLOB_SIGNED_URL_TTL_SECONDS * 1000
  const signedToken = await issueSignedToken({
    operations: ["get"],
    pathname,
    token: env.BLOB_PRIVATE_READ_WRITE_TOKEN,
    validUntil,
  })
  const { presignedUrl } = await presignUrl(signedToken, {
    access: "private",
    operation: "get",
    pathname,
    validUntil,
  })
  return presignedUrl
}
