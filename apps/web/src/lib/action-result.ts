export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again."

export const UNCONFIRMED_ACTION_MESSAGE =
  "We didn't get an answer, so this may or may not have saved. Refresh the page to check before trying again."

export type ActionResult<TData = void> =
  | { status: "success"; data: TData }
  | { status: "error"; message: string; code?: string }
