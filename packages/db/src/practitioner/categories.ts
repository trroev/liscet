/**
 * Flattens a Payload `hasMany` text field, which Payload stores as ordered rows
 * in a `*_texts` side table, back into its list of values.
 */
export const categoriesFrom = (
  texts: ReadonlyArray<{ readonly text: string | null }>
): Array<string> => texts.flatMap(({ text }) => (text === null ? [] : [text]))
