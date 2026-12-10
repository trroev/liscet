import type { ConstraintProgress } from "@repo/rules-engine/types/ProgressSummary"

type EvaluateConstraintArgs = {
  readonly kind: ConstraintProgress["kind"]
  readonly creditedHours: number
  readonly limitHours: number
}

export function evaluateConstraint({
  kind,
  creditedHours,
  limitHours,
}: EvaluateConstraintArgs): ConstraintProgress {
  const satisfied =
    kind === "min-hours"
      ? creditedHours >= limitHours
      : creditedHours <= limitHours
  return { kind, creditedHours, limitHours, satisfied }
}
