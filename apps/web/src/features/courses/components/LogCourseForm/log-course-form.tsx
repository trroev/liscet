"use client"

import type { CourseSuggestions } from "@repo/db/types/CourseSuggestions"
import type { LogCourseInput, LogCourseResult } from "../../lib/types"

import { useRouter } from "next/navigation"

import { logCourse } from "../../actions/log-course"
import { CourseFormView } from "../CourseForm"

export type LogCourseFormProps = {
  userSlug: string
  suggestions: CourseSuggestions
  onSubmit?: (input: LogCourseInput) => Promise<LogCourseResult>
}

const submitViaFormData = (input: LogCourseInput): Promise<LogCourseResult> => {
  const formData = new FormData()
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
  }
  return logCourse(formData)
}

export const LogCourseForm = ({
  userSlug,
  suggestions,
  onSubmit = submitViaFormData,
}: LogCourseFormProps): React.JSX.Element => {
  const router = useRouter()
  return (
    <CourseFormView
      onSubmit={onSubmit}
      onSuccess={() => {
        router.push(`/${userSlug}`)
      }}
      submitLabel="Log course"
      suggestions={suggestions}
    />
  )
}
