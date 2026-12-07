import createMDX from "@next/mdx"
import { withPayload } from "@payloadcms/next/withPayload"
import { withSentryConfig } from "@sentry/nextjs"
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  allowedDevOrigins: ["liscet.localhost", "*.liscet.localhost"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  transpilePackages: [
    "@repo/auth",
    "@repo/chrome",
    "@repo/env",
    "@repo/payload",
    "@repo/tailwind",
    "@repo/types",
    "@repo/ui",
    "@repo/utils",
  ],
}

const withMDX = createMDX()

export default withSentryConfig(withPayload(withMDX(nextConfig)), {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  sourcemaps: { deleteSourcemapsAfterUpload: true },
  tunnelRoute: true,
  telemetry: false,
})
