import type { RuleSetState } from "@repo/rules-engine/types/RuleSet"

const STATE_TIMEZONES = {
  CA: "America/Los_Angeles",
  CT: "America/New_York",
  MA: "America/New_York",
  MI: "America/Detroit",
} as const satisfies Record<RuleSetState, string>

export const stateToTimezone = (state: RuleSetState): string =>
  STATE_TIMEZONES[state]
