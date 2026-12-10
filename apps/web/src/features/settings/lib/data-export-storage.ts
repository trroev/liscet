export const EXPORT_LINK_TTL_MS = 24 * 60 * 60 * 1000

export const DATA_EXPORT_PATH_PREFIX = "data-exports/"

/**
 * Folder holding one Practitioner's data exports. The trailing slash keeps a
 * prefix listing from matching another id that starts with the same
 * characters.
 */
export const practitionerDataExportPrefix = ({
  practitionerId,
}: {
  readonly practitionerId: string
}): string => `${DATA_EXPORT_PATH_PREFIX}${practitionerId}/`

/** Pathname a new data export is uploaded to, before Blob adds its suffix. */
export const practitionerDataExportPathname = ({
  practitionerId,
}: {
  readonly practitionerId: string
}): string => `${practitionerDataExportPrefix({ practitionerId })}export.json`
