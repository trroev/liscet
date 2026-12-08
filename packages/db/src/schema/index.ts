import * as auth from "./auth"

export const schema = { ...auth }

export type Schema = typeof schema

export * from "./auth"
