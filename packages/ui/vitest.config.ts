import react from "@vitejs/plugin-react"
import { mergeConfig } from "vitest/config"

// @boundaries-ignore the shared Vitest config lives at the repo root
import { sharedConfig } from "../../vitest.shared"

export default mergeConfig(sharedConfig, {
  plugins: [react()],
  esbuild: {
    jsx: "automatic",
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
  },
})
