import type { Metadata } from "next"

import { CoursesView } from "~/features/courses/components/CoursesView"
import { getCoursesData } from "~/features/courses/lib/get-courses-data"
import { requireSlugOwner } from "~/lib/queries/require-slug-owner"

export const metadata: Metadata = {
  title: "Courses",
  robots: { follow: false, index: false },
}

export default async function CoursesPage({
  params,
}: {
  params: Promise<{ userSlug: string }>
}) {
  const { userSlug } = await params
  const { user } = await requireSlugOwner({ userSlug })

  const data = await getCoursesData(user.id)

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6 px-6 py-10">
      <CoursesView initialData={data} userSlug={userSlug} />
    </section>
  )
}
