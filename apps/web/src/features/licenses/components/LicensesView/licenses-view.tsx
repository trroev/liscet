"use client"

import type { LicensesData } from "../../lib/types"

import { useQuery } from "@tanstack/react-query"

import { LICENSES_QUERY_KEY } from "~/lib/query-keys"
import { getLicenses } from "../../actions/get-licenses"
import { AddLicenseDialog } from "../AddLicenseDialog"
import { LicenseCard } from "../LicenseCard"

export type LicensesViewProps = {
  initialData: LicensesData
  nowIso: string
}

export const LicensesView = ({
  initialData,
  nowIso,
}: LicensesViewProps): React.JSX.Element => {
  const { data } = useQuery({
    initialData,
    queryFn: getLicenses,
    queryKey: LICENSES_QUERY_KEY,
  })
  const today = new Date(nowIso)

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <AddLicenseDialog heldLicenses={data.licenses} />
      </div>
      {data.licenses.length === 0 ? (
        <p className="border-border bg-surface text-body-sm text-text-secondary rounded-lg border border-dashed p-6 font-sans">
          You don&apos;t have any licenses yet.
        </p>
      ) : (
        data.licenses.map((license) => (
          <LicenseCard key={license.id} license={license} today={today} />
        ))
      )}
    </div>
  )
}
