import type { Facets } from "./collection-filters";
import { siblingApi, type CmsPagination } from "./cms";
import { coverUrl } from "./cover-url";

/** The Collections page's data: owned books and the wishlist. Server-side only. */

/** What the books API returns, as far as the page uses it. */
export type ApiBook = {
  id: number;
  title: string;
  series: string | null;
  volumeNumber: string | null;
  authors: string[];
  tags: string[];
  /** Manga, Light novel, …; the API's own `genres` are bookshops' shelf names. */
  category: string | null;
  coverImageUrl: string | null;
};

/** One wishlist entry. Books and anything else share these fields. */
export type ApiWish = {
  kind: string;
  id: number;
  title: string;
  detail: string | null;
  price: string | null;
  currency: string | null;
  quantity: number | null;
  url: string | null;
  imageUrl: string | null;
};

export type CollectionItem = {
  key: string;
  title: string;
  volume: string | null;
  detail: string | null;
  image: string | null;
  price: string | null;
  quantity: number;
  href: string | null;
  /** What the filters look at; empty for wishes, which have none. */
  facets: Facets;
};

type Page<T> = { data: T[]; pagination: CmsPagination };

/** Every entry of a list, paged at the API's 100 max. */
async function listAll<T>(load: (query: string) => Promise<Page<T>>) {
  const all: T[] = [];
  for (let page = 1; ; page++) {
    const { data, pagination } = await load(`limit=100&page=${page}`);
    all.push(...data);
    if (!pagination.hasNextPage || data.length === 0) return all;
  }
}

/** Addresses come from the API, so only plain web ones reach the page. */
function webUrl(value: string | null) {
  return value && /^https?:\/\//i.test(value) ? value : null;
}

/** A cover, through the site's own image cache. */
function cover(value: string | null) {
  const source = webUrl(value);
  return source && coverUrl(source);
}

export function formatPrice(price: string | null, currency: string | null) {
  const amount = Number(price);
  if (!price || !Number.isFinite(amount)) return null;
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: currency || "THB",
      currencyDisplay: "narrowSymbol",
      ...(Number.isInteger(amount) && { maximumFractionDigits: 0 }),
    }).format(amount);
  } catch {
    // Not a currency code Intl knows.
    return `${price} ${currency}`;
  }
}

/**
 * Books in shelf order: a series stands together, by volume, where its newest
 * book is in the API's order (newest first). Only what the page shows is kept:
 * the API also has what each book cost and when it was bought.
 */
export function shelveBooks(books: readonly ApiBook[]): CollectionItem[] {
  const shelves = new Map<string, ApiBook[]>();
  for (const book of books) {
    const shelf = book.series ? `series:${book.series}` : `book:${book.id}`;
    shelves.set(shelf, [...(shelves.get(shelf) ?? []), book]);
  }
  return [...shelves.values()].flatMap((shelf) =>
    shelf
      .toSorted((a, b) =>
        (a.volumeNumber ?? "").localeCompare(b.volumeNumber ?? "", "en", {
          numeric: true,
        }),
      )
      .map((book) => ({
        key: `book-${book.id}`,
        // With a volume number, the series says the rest of the title.
        title: (book.volumeNumber && book.series) || book.title,
        volume: book.series ? book.volumeNumber : null,
        detail: book.authors.join(", ") || null,
        image: cover(book.coverImageUrl),
        price: null,
        quantity: 1,
        href: null,
        facets: {
          tag: book.tags,
          genre: book.category ? [book.category] : [],
          series: book.series ? [book.series] : [],
        },
      })),
  );
}

export function wishItem(wish: ApiWish): CollectionItem {
  return {
    key: `${wish.kind}-${wish.id}`,
    title: wish.title,
    volume: null,
    detail: wish.detail,
    image: cover(wish.imageUrl),
    price: formatPrice(wish.price, wish.currency),
    quantity: wish.quantity ?? 1,
    href: webUrl(wish.url),
    facets: { tag: [], genre: [], series: [] },
  };
}

export async function listBooks() {
  return shelveBooks(
    await listAll((query) =>
      siblingApi<Page<ApiBook>>("books", `books?${query}`),
    ),
  );
}

export async function listWishes() {
  const wishes = await listAll((query) =>
    siblingApi<Page<ApiWish>>("wishlist", `wishes?${query}`),
  );
  return wishes.map(wishItem);
}
