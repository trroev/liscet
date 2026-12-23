export type TitleSuggestion = Readonly<{
  title: string
  provider: string | null
}>

export type CourseSuggestions = Readonly<{
  providers: readonly string[]
  titles: readonly TitleSuggestion[]
}>
