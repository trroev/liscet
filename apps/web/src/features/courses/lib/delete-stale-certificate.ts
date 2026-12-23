import "server-only"

import { createLogger } from "@repo/logger"
import { captureException } from "@repo/logger/observability"

import { deleteCertificateBlob } from "./certificate-blob"

const log = createLogger({ name: "courses.certificate" })

/**
 * Deletes a certificate blob no Course points at any more, after the write
 * that detached it has committed. A failure is reported, not thrown: the
 * Practitioner's change already succeeded, and the orphaned blob is
 * unreachable.
 */
export const deleteStaleCertificate = async (
  pathname: string,
): Promise<void> => {
  try {
    await deleteCertificateBlob({ pathname })
  } catch (error) {
    log
      .withError(error)
      .withMetadata({ pathname })
      .error("certificate blob delete failed after its Course stopped using it")
    captureException(error)
  }
}
