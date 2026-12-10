import type { RuleSet } from "@repo/rules-engine/types/RuleSet"

export const miLmswCRuleSet = {
  state: "MI",
  licenseType: "LMSW-C",
  version: 2,
  renewalCycleMonths: 36,
  totalHours: 45,
  acceptedFormats: ["live", "home-study", "in-person"],
  categoryMinimums: [
    { category: "ethics", minHours: 5 },
    { category: "pain-symptom-management", minHours: 2 },
    { category: "human-trafficking", minHours: 2 },
  ],
  formatConstraints: [
    { kind: "min-hours", formats: ["live", "in-person"], hours: 22.5 },
  ],
  approvingBodyCaps: [],
  specialRequirements: [],
  carryOverMaxHours: null,
} as const satisfies RuleSet
