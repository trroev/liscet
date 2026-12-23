import path from "node:path"
import { fileURLToPath } from "node:url"
import react from "@vitejs/plugin-react"
import { mergeConfig } from "vitest/config"

// @boundaries-ignore the shared Vitest config lives at the repo root
import { sharedConfig } from "../../vitest.shared"

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default mergeConfig(sharedConfig, {
  plugins: [react()],
  esbuild: {
    jsx: "automatic",
  },
  resolve: {
    alias: {
      "~": path.resolve(dirname, "./src"),
    },
  },
  test: {
    setupFiles: ["@repo/testing/msw/setup"],
  },
})
