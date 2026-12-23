"use client"

import type { CourseSuggestions } from "@repo/db/types/CourseSuggestions"
import type {
  CourseFormValues,
  EditCourseInput,
  EditCourseResult,
} from "../../lib/types"

import { useRouter } from "next/navigation"

import { editCourse } from "../../actions/edit-course"
import { CourseFormView } from "../CourseForm"

export type EditCourseFormProps = {
  courseId: string
  hasCertificate: boolean
  initialValues: CourseFormValues
  suggestions: CourseSuggestions
  userSlug: string
}

const submitViaFormData = (
  courseId: string,
  input: EditCourseInput,
): Promise<EditCourseResult> => {
  const formData = new FormData()
  formData.set("courseId", courseId)
  formData.set("title", input.title)
  if (input.provider) {
    formData.set("provider", input.provider)
  }
  if (input.approvingBody) {
    formData.set("approvingBody", input.approvingBody)
  }
  formData.set("completedAt", input.completedAt)
  formData.set("hours", String(input.hours))
  formData.set("format", input.format)
  for (const category of input.subjectCategories) {
    formData.append("subjectCategories", category)
  }
  if (input.certificate) {
    formData.set("certificate", input.certificate)
  } else if (input.removeCertificate) {
    formData.set("removeCertificate", "true")
  }
  return editCourse(formData)
}

export const EditCourseForm = ({
  courseId,
  hasCertificate,
  initialValues,
  suggestions,
  userSlug,
}: EditCourseFormProps): React.JSX.Element => {
  const router = useRouter()
  return (
    <CourseFormView
      hasCertificate={hasCertificate}
      initialValues={initialValues}
      onSubmit={(input) => submitViaFormData(courseId, input)}
      onSuccess={() => {
        router.push(`/${userSlug}/courses`)
      }}
      submitLabel="Save changes"
      suggestions={suggestions}
    />
  )
}
