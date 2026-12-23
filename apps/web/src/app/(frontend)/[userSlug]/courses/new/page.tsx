import type { Metadata } from "next"

import { LogCourseForm } from "~/features/courses/components/LogCourseForm"
import { getCourseSuggestionsData } from "~/features/courses/lib/get-course-suggestions-data"
import { requireSlugOwner } from "~/lib/queries/require-slug-owner"

export const metadata: Metadata = {
  title: "Log a course",
  robots: { follow: false, index: false },
}

export default async function LogCoursePage({
  params,
}: {
  params: Promise<{ userSlug: string }>
}) {
  const { userSlug } = await params
  const { user } = await requireSlugOwner({ userSlug })
  const suggestions = await getCourseSuggestionsData(user.id)

  return (
    <section className="mx-auto w-full max-w-2xl space-y-6 px-6 py-10">
      <header className="space-y-1">
        <h1 className="font-display text-heading-lg text-text-primary">
          Log a course
        </h1>
        <p className="text-body-sm text-text-muted font-sans">
          Record a continuing-education course. Credits update on your dashboard
          once saved.
        </p>
      </header>
      <LogCourseForm suggestions={suggestions} userSlug={userSlug} />
    </section>
  )
}
