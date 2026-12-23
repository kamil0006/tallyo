/** Lower case without Polish or other accents, so "zaplacic" finds "Zapłacić". */
export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}

/** True when every word of the query appears somewhere in the text. */
export function matchesSearch(text: string, query: string): boolean {
  const haystack = normalizeForSearch(text)
  return normalizeForSearch(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word))
}

/** Order of results: names starting with the query, then names containing it, then other matches. */
export function searchRank(label: string, query: string): number {
  const position = normalizeForSearch(label).indexOf(normalizeForSearch(query))
  return position === 0 ? 0 : position > 0 ? 1 : 2
}
