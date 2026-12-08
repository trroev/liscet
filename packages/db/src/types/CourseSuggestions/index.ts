export type TitleSuggestion = Readonly<{
  title: string
  provider: string | null
}>

/**
 * Values a Practitioner has entered on their own past Courses, distinct and
 * most recent completion first, for suggesting while they log a new Course.
 */
export type CourseSuggestions = Readonly<{
  providers: ReadonlyArray<string>
  titles: ReadonlyArray<TitleSuggestion>
}>
