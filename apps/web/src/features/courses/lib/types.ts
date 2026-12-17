import type { Course } from "@repo/db/types/Course"
import type {
  ApprovingBody,
  CourseFormat,
  SubjectCategory,
} from "@repo/rules-engine/types/RuleSet"
import type { ActionResult } from "~/lib/action-result"
import type { CertificateKind } from "./certificate-upload"
import type { LogCourseValues } from "./schema"

export type CourseFormValues = {
  approvingBody: ApprovingBody | ""
  completedAt: string
  format: CourseFormat | ""
  hours: string
  provider: string
  subjectCategories: Array<SubjectCategory>
  title: string
}

export type LogCourseInput = LogCourseValues & {
  certificate?: File | null
}

export type LogCourseData = {
  courseId: string
}

export type LogCourseResult = ActionResult<LogCourseData>

export type EditCourseInput = LogCourseInput & {
  /** Detach the current certificate. Ignored when a new one is uploaded. */
  removeCertificate?: boolean
}

export type EditCourseResult = ActionResult<LogCourseData>

export type CourseCreditView = {
  id: string
  licenseLabel: string
  licenseNumber: string
  creditedHours: number
  creditedCategories: Array<string>
}

export type CourseView = {
  id: string
  title: string
  provider: string | null
  completedAt: string
  hours: number
  format: Course["format"]
  subjectCategories: Array<string>
  hasCertificate: boolean
  credits: Array<CourseCreditView>
}

export type CoursesData = {
  courses: Array<CourseView>
}

export type CertificateUrlData = {
  kind: CertificateKind
  url: string
}

export type CertificateUrlResult = ActionResult<CertificateUrlData>
