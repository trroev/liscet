"use client"

import type { CoursesData } from "../../lib/types"

import Link from "next/link"

import { Button } from "@repo/ui/components/Button"
import { useQuery } from "@tanstack/react-query"

import { COURSES_QUERY_KEY } from "~/lib/query-keys"
import { getCourses } from "../../actions/get-courses"
import { CoursesList } from "../CoursesList"

export type CoursesViewProps = {
  initialData: CoursesData
  userSlug: string
}

export const CoursesView = ({
  initialData,
  userSlug,
}: CoursesViewProps): React.JSX.Element => {
  const { data } = useQuery({
    initialData,
    queryFn: getCourses,
    queryKey: COURSES_QUERY_KEY,
  })

  return (
    <>
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-heading-lg text-text-primary">
            Courses
          </h1>
          <p className="text-body-sm text-text-muted font-sans">
            Your logged continuing-education courses and the credits they
            earned.
          </p>
        </div>
        {data.courses.length > 0 ? (
          <Button
            nativeButton={false}
            render={<Link href={`/${userSlug}/courses/new`} />}
            size="sm"
          >
            Log a course
          </Button>
        ) : null}
      </header>
      <CoursesList courses={data.courses} userSlug={userSlug} />
    </>
  )
}
