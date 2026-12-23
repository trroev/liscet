import type { LogLevelType } from "loglayer"

export const LOG_LEVELS = [
  "trace",
  "debug",
  "info",
  "warn",
  "error",
  "fatal",
] as const satisfies readonly LogLevelType[]

export type LogLevel = (typeof LOG_LEVELS)[number]
