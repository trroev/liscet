"use client"

import type { QueryKey } from "@tanstack/react-query"
import type { ActionResult } from "./action-result"

import { useCallback, useState } from "react"

import { captureException } from "@repo/logger/observability"
import { useQueryClient } from "@tanstack/react-query"

import { UNCONFIRMED_ACTION_MESSAGE } from "./action-result"

type ActionError<TResult> = TResult & { status: "error" }

const isActionError = <TResult extends ActionResult<unknown>>(
  result: TResult
): result is ActionError<TResult> => result.status === "error"

const runAction = async <TResult,>(
  action: () => Promise<TResult>
): Promise<TResult | null> => {
  try {
    return await action()
  } catch (cause) {
    captureException(cause)
    return null
  }
}

export type UseActionFormOptions<
  TData,
  TResult extends ActionResult<TData> = ActionResult<TData>,
> = {
  /**
   * Runs before the default error handling. Return `true` to signal the error
   * was fully handled and suppress the built-in `serverError` message; return
   * `false` / nothing to fall through to it.
   */
  onError?: (error: ActionError<TResult>) => boolean | undefined
  onNoAnswer?: () => void
  onSuccess?: (data: TData) => void | Promise<void>
  queryKeys?: readonly QueryKey[]
}

export type UseActionForm<
  TData,
  TResult extends ActionResult<TData> = ActionResult<TData>,
> = {
  clearServerError: () => void
  serverError: string | undefined
  submit: (action: () => Promise<TResult>) => Promise<void>
}

export const useActionForm = <
  TData = void,
  TResult extends ActionResult<TData> = ActionResult<TData>,
>({
  onError,
  onNoAnswer,
  onSuccess,
  queryKeys,
}: UseActionFormOptions<TData, TResult> = {}): UseActionForm<
  TData,
  TResult
> => {
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState<string | undefined>()

  const clearServerError = useCallback((): void => {
    setServerError(undefined)
  }, [])

  const refreshQueries = useCallback(async (): Promise<void> => {
    await Promise.all(
      (queryKeys ?? []).map((queryKey) =>
        queryClient.invalidateQueries({ queryKey })
      )
    )
  }, [queryClient, queryKeys])

  const submit = useCallback(
    async (action: () => Promise<TResult>): Promise<void> => {
      setServerError(undefined)
      const result = await runAction(action)
      if (result === null) {
        setServerError(UNCONFIRMED_ACTION_MESSAGE)
        onNoAnswer?.()
        void refreshQueries()
        return
      }
      if (isActionError(result)) {
        if (onError?.(result) !== true) {
          setServerError(result.message)
        }
        return
      }
      if (result.status !== "success") {
        return
      }
      await refreshQueries()
      await onSuccess?.(result.data)
    },
    [onError, onNoAnswer, onSuccess, refreshQueries]
  )

  return { clearServerError, serverError, submit }
}
