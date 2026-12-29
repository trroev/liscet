import "server-only"

import type { ActionResult } from "./action-result"

import { unstable_rethrow } from "next/navigation"

import { captureException } from "@sentry/nextjs"

import { GENERIC_ERROR_MESSAGE } from "./action-result"

export const INTERNAL_ERROR_RESULT = {
  code: "INTERNAL_ERROR",
  message: GENERIC_ERROR_MESSAGE,
  status: "error",
} as const

export const withErrorPolicy = async <TResult>(
  run: () => Promise<TResult>
): Promise<TResult | typeof INTERNAL_ERROR_RESULT> => {
  try {
    return await run()
  } catch (error) {
    unstable_rethrow(error)
    captureException(error)
    return INTERNAL_ERROR_RESULT
  }
}

export const serverAction =
  <TArgs extends readonly unknown[], TData>(
    action: (...args: TArgs) => Promise<ActionResult<TData>>
  ): ((...args: TArgs) => Promise<ActionResult<TData>>) =>
  (...args: TArgs): Promise<ActionResult<TData>> =>
    withErrorPolicy(() => action(...args))
