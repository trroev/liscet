import { captureRequestError } from "@sentry/nextjs"

export const register = async (): Promise<void> => {
  // biome-ignore lint/suspicious/noUndeclaredEnvVars: Next.js sets NEXT_RUNTIME itself, so Turborepo has nothing to pass through or hash
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("../sentry.server.config")
  }
  // biome-ignore lint/suspicious/noUndeclaredEnvVars: Next.js sets NEXT_RUNTIME itself, so Turborepo has nothing to pass through or hash
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("../sentry.edge.config")
  }
}

export const onRequestError = captureRequestError
