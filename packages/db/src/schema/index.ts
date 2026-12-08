import * as auth from "./auth"
import * as domain from "./domain"

export const schema = { ...auth, ...domain }

export type Schema = typeof schema

export * from "./auth"
export * from "./domain"
