import { z } from "zod"

export type FileIntakeConfig = {
  readonly maxBytes: number
  readonly mimeTypes: readonly string[]
  readonly label: string
}

const MIME_LABELS: Readonly<Partial<Record<string, string>>> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/webp": "WebP",
}

const describeMimeType = (mimeType: string): string => {
  const [, subtype] = mimeType.split("/")
  return MIME_LABELS[mimeType] ?? (subtype ?? mimeType).toUpperCase()
}

const formatList = (items: readonly string[]): string => {
  if (items.length <= 1) {
    return items[0] ?? ""
  }
  if (items.length === 2) {
    return `${items[0]} or ${items[1]}`
  }
  return `${items.slice(0, -1).join(", ")}, or ${items.at(-1)}`
}

const capitalize = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1)

export const fileIntake = ({
  maxBytes,
  mimeTypes,
  label,
}: FileIntakeConfig): z.ZodType<File> => {
  const allowed: readonly string[] = mimeTypes
  const isAllowedMimeType = (value: string): boolean => allowed.includes(value)

  const subject = capitalize(label)
  const maxMegabytes = maxBytes / (1024 * 1024)
  const noun = mimeTypes.every((mimeType) => mimeType.startsWith("image/"))
    ? "image"
    : "file"
  const typeList = formatList(mimeTypes.map(describeMimeType))

  return z
    .instanceof(File, { message: `Provide a valid ${label} ${noun}.` })
    .refine((file) => file.size > 0, {
      message: `Provide a valid ${label} ${noun}.`,
    })
    .refine((file) => file.size <= maxBytes, {
      message: `${subject} must be under ${maxMegabytes} MB.`,
    })
    .refine((file) => isAllowedMimeType(file.type), {
      message: `${subject} must be a ${typeList} ${noun}.`,
    })
}
