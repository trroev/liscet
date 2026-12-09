import type { NewCourse } from "@repo/db/practitioner"
import { certificateFileSchema } from "./certificate-upload"
import { logCourseSchema } from "./schema"

export type ParsedCourseFormData =
  | Readonly<{ status: "ok"; course: NewCourse; certificate: File | null }>
  | Readonly<{ status: "error"; message: string }>

/**
 * Validates the Course fields and optional certificate a course form posts,
 * shared by logging and editing a Course.
 */
export const parseCourseFormData = (
  formData: FormData
): ParsedCourseFormData => {
  const providerEntry = formData.get("provider")
  const parsed = logCourseSchema.safeParse({
    completedAt: formData.get("completedAt"),
    format: formData.get("format"),
    hours: formData.get("hours"),
    provider: providerEntry ? String(providerEntry) : "",
    subjectCategories: formData.getAll("subjectCategories").map(String),
    title: formData.get("title"),
  })
  if (!parsed.success) {
    return {
      message: parsed.error.issues[0]?.message ?? "Check the form for errors.",
      status: "error",
    }
  }
  const values = parsed.data
  const course: NewCourse = {
    completedAt: new Date(values.completedAt),
    format: values.format,
    hours: values.hours,
    provider: values.provider || null,
    subjectCategories: values.subjectCategories,
    title: values.title,
  }

  const certificateEntry = formData.get("certificate")
  if (!(certificateEntry instanceof File) || certificateEntry.size === 0) {
    return { certificate: null, course, status: "ok" }
  }
  const parsedFile = certificateFileSchema.safeParse(certificateEntry)
  if (!parsedFile.success) {
    return {
      message:
        parsedFile.error.issues[0]?.message ??
        "Upload a valid certificate file.",
      status: "error",
    }
  }
  return { certificate: parsedFile.data, course, status: "ok" }
}
