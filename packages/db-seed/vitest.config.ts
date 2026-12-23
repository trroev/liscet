import { mergeConfig } from "vitest/config"

// @boundaries-ignore the shared Vitest config lives at the repo root
import { sharedConfig } from "../../vitest.shared"

export default mergeConfig(sharedConfig, { test: { hookTimeout: 30_000 } })
