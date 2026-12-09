import { fileIntake } from "~/lib/file-intake"

export const CERTIFICATE_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const satisfies ReadonlyArray<string>

export const CERTIFICATE_MAX_BYTES = 10 * 1024 * 1024

export const certificateFileSchema = fileIntake({
  maxBytes: CERTIFICATE_MAX_BYTES,
  mimeTypes: CERTIFICATE_MIME_TYPES,
  label: "certificate",
})

const EXTENSION_BY_MIME_TYPE = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const satisfies Record<(typeof CERTIFICATE_MIME_TYPES)[number], string>

const isCertificateMimeType = (
  value: string
): value is keyof typeof EXTENSION_BY_MIME_TYPE =>
  Object.hasOwn(EXTENSION_BY_MIME_TYPE, value)

/**
 * The private-store pathname for a certificate: an id plus an extension from
 * its validated MIME type. Never derived from the uploaded filename, which may
 * hold personal details or non-ASCII characters that break Vercel Blob's
 * signed-URL scope (#236).
 */
export const certificatePathname = ({
  contentType,
  id,
}: {
  readonly contentType: string
  readonly id: string
}): string => {
  const extension = isCertificateMimeType(contentType)
    ? EXTENSION_BY_MIME_TYPE[contentType]
    : "bin"
  return `certificates/${id}.${extension}`
}

export type CertificateKind = "image" | "pdf" | "other"

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"])

/**
 * How to show a stored certificate, from its pathname's extension. Covers
 * both generated pathnames and the original filenames stored before #236.
 */
export const certificateKind = (pathname: string): CertificateKind => {
  const extension = pathname.split(".").at(-1)?.toLowerCase() ?? ""
  if (extension === "pdf") {
    return "pdf"
  }
  return IMAGE_EXTENSIONS.has(extension) ? "image" : "other"
}
