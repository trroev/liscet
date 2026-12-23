import type { NextConfig } from "next"

import createMDX from "@next/mdx"
import { withSentryConfig } from "@sentry/nextjs"

const nextConfig: NextConfig = {
  allowedDevOrigins: ["liscet.localhost", "*.liscet.localhost"],
  transpilePackages: [
    "@repo/auth",
    "@repo/chrome",
    "@repo/db",
    "@repo/env",
    "@repo/ui",
    "@repo/utils",
  ],
}

const withMDX = createMDX()

export default withSentryConfig(withMDX(nextConfig), {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  sourcemaps: { deleteSourcemapsAfterUpload: true },
  tunnelRoute: true,
  telemetry: false,
})
