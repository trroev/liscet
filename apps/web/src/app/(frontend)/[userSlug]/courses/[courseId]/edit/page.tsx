import type { Metadata } from "next"

import { notFound } from "next/navigation"

import { EditCourseForm } from "~/features/courses/components/EditCourseForm"
import { getEditCourseData } from "~/features/courses/lib/get-edit-course-data"
import { requireSlugOwner } from "~/lib/queries/require-slug-owner"

export const metadata: Metadata = {
  title: "Edit course",
  robots: { follow: false, index: false },
}

export default async function EditCoursePage({
  params,
}: {
  params: Promise<{ userSlug: string; courseId: string }>
}) {
  const { userSlug, courseId } = await params
  const { user } = await requireSlugOwner({ userSlug })
  const data = await getEditCourseData({ courseId, practitionerId: user.id })
  if (data === null) {
    notFound()
  }

  return (
    <section className="mx-auto w-full max-w-2xl space-y-6 px-6 py-10">
      <header className="space-y-1">
        <h1 className="font-display text-heading-lg text-text-primary">
          Edit course
        </h1>
        <p className="text-body-sm text-text-muted font-sans">
          Saving re-checks which of your licenses this course counts toward.
        </p>
      </header>
      <EditCourseForm
        courseId={courseId}
        hasCertificate={data.hasCertificate}
        initialValues={data.initialValues}
        suggestions={data.suggestions}
        userSlug={userSlug}
      />
    </section>
  )
}
