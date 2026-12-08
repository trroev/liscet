/**
 * Outcome of resolving a Practitioner's certificate for one Course. A Course
 * the Practitioner does not own collapses to `not-found`, so the ownership
 * boundary is indistinguishable from absence.
 */
export type CertificateResult =
  | { readonly status: "ok"; readonly blobPathname: string }
  | { readonly status: "no-certificate" }
  | { readonly status: "not-found" }
