/** Filtering the Collections page's books. Runs in the browser, on the loaded list. */

export const FILTERS = ["tag", "genre", "series"] as const;

export type FilterId = (typeof FILTERS)[number];
/** The values a book can be found by. */
export type Facets = Record<FilterId, string[]>;
export type Selection = Partial<Record<FilterId, string>>;

/** Thai names of the API's genres, which are in English. */
const GENRES_TH: Record<string, string> = {
  manga: "มังงะ",
  "light novel": "ไลท์โนเวล",
  webtoon: "เว็บตูน",
};

/** A genre's name in Thai, or as it is when it has none here yet. */
export function thaiGenre(genre: string) {
  return GENRES_TH[genre.toLowerCase()] ?? genre;
}

type Filterable = { facets: Facets };

function matches(item: Filterable, selection: Selection) {
  return FILTERS.every((id) => {
    const value = selection[id];
    return value === undefined || item.facets[id].includes(value);
  });
}

/** Items matching every chosen value. */
export function filterItems<T extends Filterable>(
  items: readonly T[],
  selection: Selection,
) {
  return items.filter((item) => matches(item, selection));
}

/**
 * The filters an address asks for (?tag=…&genre=…&series=…), upper and lower
 * case alike. Values no item has are ignored, so an old link still shows books.
 */
export function readSelection(
  items: readonly Filterable[],
  params: { get(name: string): string | null } | null,
): Selection {
  const selection: Selection = {};
  for (const id of FILTERS) {
    const wanted = params?.get(id)?.toLowerCase();
    if (!wanted) continue;
    const value = items
      .flatMap((item) => item.facets[id])
      .find((candidate) => candidate.toLowerCase() === wanted);
    if (value !== undefined) selection[id] = value;
  }
  return selection;
}

/**
 * A filter's values with how many items each would leave next to the other
 * filters, most first. Values that would leave none are left out, except the
 * chosen one.
 */
export function filterOptions(
  items: readonly Filterable[],
  id: FilterId,
  selection: Selection,
) {
  const counts = new Map<string, number>();
  const chosen = selection[id];
  if (chosen !== undefined) counts.set(chosen, 0);
  for (const item of filterItems(items, { ...selection, [id]: undefined }))
    for (const value of new Set(item.facets[id]))
      counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}
