export type TitleSuggestion = Readonly<{
  title: string
  provider: string | null
}>

export type CourseSuggestions = Readonly<{
  providers: ReadonlyArray<string>
  titles: ReadonlyArray<TitleSuggestion>
}>
