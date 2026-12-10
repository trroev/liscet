import type { RuleSetState } from "@repo/rules-engine/types/RuleSet"

const STATE_NAMES = {
  CA: "California",
  CT: "Connecticut",
  MA: "Massachusetts",
  MI: "Michigan",
} as const satisfies Record<RuleSetState, string>

const isKnownState = (state: string): state is RuleSetState =>
  Object.hasOwn(STATE_NAMES, state)

const stateName = (state: string): string =>
  isKnownState(state) ? STATE_NAMES[state] : state

export const formatLicenseLabel = ({
  state,
  licenseType,
}: {
  state: string
  licenseType: string
}): string => `${stateName(state)} — ${licenseType}`
