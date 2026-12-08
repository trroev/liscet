import type { courses } from "../../schema"

export type Course = typeof courses.$inferSelect & {
  readonly subjectCategories: Array<string>
}
