"use client"

import type { DashboardData } from "../../lib/types"

import Link from "next/link"

import { Button } from "@repo/ui/components/Button"
import { useQuery } from "@tanstack/react-query"

import { DASHBOARD_QUERY_KEY } from "~/lib/query-keys"
import { getDashboardSummary } from "../../actions/get-dashboard-summary"
import { LicenseProgressCard } from "../LicenseProgressCard"

export type DashboardViewProps = {
  initialData: DashboardData
  userSlug: string
  nowIso: string
}

export const DashboardView = ({
  initialData,
  userSlug,
  nowIso,
}: DashboardViewProps): React.JSX.Element => {
  const { data } = useQuery({
    initialData,
    queryFn: getDashboardSummary,
    queryKey: DASHBOARD_QUERY_KEY,
  })
  const today = new Date(nowIso)

  if (data.licenses.length === 0) {
    return (
      <div className="border-border bg-surface space-y-3 rounded-lg border p-6">
        <p className="text-body-sm text-text-secondary font-sans">
          You don&apos;t have any active licenses yet.
        </p>
        <Button
          nativeButton={false}
          render={<Link href={`/${userSlug}/licenses`} />}
          size="sm"
        >
          Add a license
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {data.licenses.map((view) => (
        <LicenseProgressCard
          hasCourses={data.hasCourses}
          key={view.id}
          today={today}
          userSlug={userSlug}
          view={view}
        />
      ))}
    </div>
  )
}
