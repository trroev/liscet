import type {
  CourseSuggestions,
  TitleSuggestion,
} from "../types/CourseSuggestions"

const suggestionKey = (value: string): string => value.trim().toLowerCase()

const distinctBy = <TItem>({
  items,
  keyOf,
}: {
  items: readonly TItem[]
  keyOf: (item: TItem) => string
}): TItem[] => {
  const seen = new Set<string>()
  return items.filter((item) => {
    const key = keyOf(item)
    if (key === "" || seen.has(key)) {
      return false
    }
    seen.add(key)
    return true
  })
}

export const toCourseSuggestions = (
  courses: readonly TitleSuggestion[],
): CourseSuggestions => ({
  providers: distinctBy({
    items: courses.flatMap(({ provider }) =>
      provider === null ? [] : [provider],
    ),
    keyOf: suggestionKey,
  }).map((provider) => provider.trim()),
  titles: distinctBy({
    items: courses,
    keyOf: ({ title }) => suggestionKey(title),
  }).map(({ title, provider }) => ({
    provider: provider?.trim() || null,
    title: title.trim(),
  })),
})
