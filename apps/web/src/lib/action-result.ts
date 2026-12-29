export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again."

export type ActionResult<TData = void> =
  | { status: "success"; data: TData }
  | { status: "error"; message: string; code?: string }
