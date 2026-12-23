import { match, P } from "ts-pattern"

export type PageItem = number | "ellipsis"

export const getPageItems = ({
  current,
  total,
}: {
  current: number
  total: number
}): PageItem[] =>
  match(total)
    .with(P.number.lte(7), (t) => Array.from({ length: t }, (_, i) => i + 1))
    .otherwise(() => {
      const rangeStart = Math.max(2, current - 1)
      const rangeEnd = Math.min(total - 1, current + 1)

      const window: PageItem[] = Array.from(
        { length: rangeEnd - rangeStart + 1 },
        (_, i) => rangeStart + i,
      )

      const leading = match(rangeStart > 2)
        .with(true, (): PageItem[] => ["ellipsis"])
        .with(false, (): PageItem[] => [])
        .exhaustive()

      const trailing = match(rangeEnd < total - 1)
        .with(true, (): PageItem[] => ["ellipsis"])
        .with(false, (): PageItem[] => [])
        .exhaustive()

      return [1, ...leading, ...window, ...trailing, total]
    })
