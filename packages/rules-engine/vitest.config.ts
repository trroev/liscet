import { mergeConfig } from "vitest/config"
// @boundaries-ignore the shared Vitest config lives at the repo root
import { sharedConfig } from "../../vitest.shared"

export default mergeConfig(sharedConfig, {
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/*.test.ts",
        "src/index.ts",
        "src/evaluators/index.ts",
        "src/types/index.ts",
        "src/types/CourseCreditResult/index.ts",
        "src/types/EvaluatedCourse/index.ts",
        "src/types/ProgressSummary/index.ts",
      ],
    },
  },
})
