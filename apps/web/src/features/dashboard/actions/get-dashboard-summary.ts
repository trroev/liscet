"use server"

import "server-only"

import { requireViewer } from "~/lib/queries/current-viewer"
import { getDashboardData } from "../lib/get-dashboard-data"
import type { DashboardData } from "../lib/types"

export type { DashboardData, LicenseSummaryView } from "../lib/types"

export const getDashboardSummary = async (): Promise<DashboardData> => {
  const { user } = await requireViewer({ onboarded: true })
  return getDashboardData(user.id, new Date())
}
