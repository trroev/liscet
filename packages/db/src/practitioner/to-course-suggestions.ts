import type {
  CourseSuggestions,
  TitleSuggestion,
} from "../types/CourseSuggestions"

const suggestionKey = (value: string): string => value.trim().toLowerCase()

const distinctBy = <TItem>({
  items,
  keyOf,
}: {
  items: ReadonlyArray<TItem>
  keyOf: (item: TItem) => string
}): Array<TItem> => {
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

/**
 * Reduce a Practitioner's Courses, most recent first, to distinct Provider and
 * title suggestions. Values that differ only in case or surrounding spaces
 * count as one, keeping the most recent spelling.
 */
export const toCourseSuggestions = (
  courses: ReadonlyArray<TitleSuggestion>
): CourseSuggestions => ({
  providers: distinctBy({
    items: courses.flatMap(({ provider }) =>
      provider === null ? [] : [provider]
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
