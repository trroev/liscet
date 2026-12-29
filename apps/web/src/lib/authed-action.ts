import "server-only"

import type { Practitioner } from "@repo/db/types/Practitioner"
import type { z } from "zod"

import { scopeSentry } from "@repo/logger/observability"

import { viewer } from "~/lib/queries/current-viewer"
import { withErrorPolicy } from "~/lib/server-action"

export type AuthedActionError = {
  readonly status: "error"
  readonly code: "UNAUTHENTICATED" | "INVALID_INPUT" | "INTERNAL_ERROR"
  readonly message: string
}

type AuthedContext<TInput> = {
  readonly user: Practitioner
  readonly input: TInput
}

type AuthedHandler<TInput, TResult> = (
  context: AuthedContext<TInput>
) => Promise<TResult>

const UNAUTHENTICATED: AuthedActionError = {
  code: "UNAUTHENTICATED",
  message: "You must be signed in.",
  status: "error",
}

const invalidInput = (message: string | undefined): AuthedActionError => ({
  code: "INVALID_INPUT",
  message: message ?? "Check the form and retry.",
  status: "error",
})

export function authedAction<TSchema extends z.ZodType, TResult>(
  schema: TSchema,
  handler: AuthedHandler<z.output<TSchema>, TResult>
): (input: z.input<TSchema>) => Promise<TResult | AuthedActionError>
export function authedAction<TInput, TResult>(
  handler: AuthedHandler<TInput, TResult>
): (input: TInput) => Promise<TResult | AuthedActionError>
export function authedAction(
  schemaOrHandler: z.ZodType | AuthedHandler<unknown, unknown>,
  maybeHandler?: AuthedHandler<unknown, unknown>
): (input: unknown) => Promise<unknown> {
  const [schema, handler] =
    typeof schemaOrHandler === "function"
      ? [null, schemaOrHandler]
      : [schemaOrHandler, maybeHandler]
  if (handler === undefined) {
    throw new TypeError("authedAction needs a handler")
  }

  return (input: unknown): Promise<unknown> =>
    withErrorPolicy(async () => {
      const current = await viewer()
      if (!current?.user) {
        return UNAUTHENTICATED
      }
      scopeSentry({ practitionerId: current.user.id })

      let resolvedInput = input
      if (schema) {
        const parsed = schema.safeParse(input)
        if (!parsed.success) {
          return invalidInput(parsed.error.issues[0]?.message)
        }
        resolvedInput = parsed.data
      }

      return handler({ input: resolvedInput, user: current.user })
    })
}
