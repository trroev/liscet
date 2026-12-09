import "server-only"

import { randomUUID } from "node:crypto"
import { env } from "@repo/env/blob"
import { del, issueSignedToken, presignUrl, put } from "@vercel/blob"
import { certificatePathname } from "./certificate-upload"

/**
 * Uploads certificate bytes as a PRIVATE Vercel Blob. Private blobs are not
 * reachable via their raw URL — they can only be read through a short-lived
 * presigned URL (see {@link presignCertificateUrl}). Certificates are uploaded
 * with the `@vercel/blob` SDK against the private store
 * (`BLOB_PRIVATE_READ_WRITE_TOKEN`), under a generated ASCII pathname (see
 * {@link certificatePathname}), and the returned pathname is stored on the
 * Course.
 */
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
    }
  )
  return { pathname }
}

/**
 * Deletes a private certificate blob with the private-store token, when its
 * Course is deleted or the Course write rolls back.
 */
export const deleteCertificateBlob = async ({
  pathname,
}: {
  readonly pathname: string
}): Promise<void> => {
  await del(pathname, { token: env.BLOB_PRIVATE_READ_WRITE_TOKEN })
}

/**
 * Mints a short-lived presigned GET URL for a private certificate blob, signed
 * with `BLOB_PRIVATE_READ_WRITE_TOKEN`. The URL expires after
 * `BLOB_SIGNED_URL_TTL_SECONDS` (default 300s).
 */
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
