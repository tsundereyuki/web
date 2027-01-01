/** Content API client for the CMS (docs: tsnyk/system docs/cms/API.md). Server-side only. */

import { pairLanguages, type Localized } from "./blog";
import type { Language } from "../site-settings";

const CMS_URL = (process.env.CMS_URL || "https://sys.yktn.moe/-/cms").replace(
  /\/+$/,
  "",
);
const REVALIDATE_SECONDS = 60;

export type CmsMedia = {
  id: number;
  url: string;
  alt: string | null;
  width: number | null;
  height: number | null;
  sizes?: Partial<
    Record<
      "thumbnail" | "card" | "large" | "og",
      { url: string; width: number; height: number }
    >
  >;
};
export type CmsTaxonomy = { id: number; name: string; slug: string };
export type CmsAuthor = { id: number; name: string; slug: string };

export type CmsPost = {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  publishedAt: string;
  updatedAt: string;
  readingTime: number | null;
  featured: boolean;
  featuredImage: CmsMedia | null;
  author: CmsAuthor | null;
  categories: CmsTaxonomy[];
  tags: CmsTaxonomy[];
  seo?: {
    title: string | null;
    description: string | null;
    image: CmsMedia | null;
    canonicalUrl: string | null;
  };
  contentHtml?: string;
  /** With ?locale=: the language served, and every one the post has. */
  locale?: string;
  locales?: string[];
};

export type CmsPagination = {
  page: number;
  limit: number;
  totalDocs: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};

export class CmsNotFoundError extends Error {}

const CMS_TIMEOUT_MS = 8_000;

function cms<T>(path: string) {
  return contentApi<T>(`${CMS_URL}/api/v1/${path}`, "cms");
}

/**
 * The CMS's sibling apps (/-/books, /-/wishlist): same host, same key, same
 * response shape.
 */
export function siblingApi<T>(app: "books" | "wishlist", path: string) {
  return contentApi<T>(new URL(`/-/${app}/api/v1/${path}`, CMS_URL).href, app);
}

/**
 * One of the Live2D model's files, from the CMS's file store: same host and
 * key. The time limit is for the store to answer, not for the whole download.
 */
export async function modelFile(path: string) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), CMS_TIMEOUT_MS);
  try {
    return await fetch(new URL(`/-/files/api/v1/raw/Fuyuka/${path}`, CMS_URL), {
      headers: authorization(),
      cache: "no-store",
      signal: abort.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function authorization() {
  const secret = process.env.CMS_API_SECRET;
  if (!secret) throw new Error("CMS_API_SECRET is not set");
  return { Authorization: `Bearer ${secret}` };
}

async function contentApi<T>(url: string, tag: string): Promise<T> {
  const res = await fetch(url, {
    headers: authorization(),
    next: { revalidate: REVALIDATE_SECONDS, tags: [tag] },
    // A stalled CMS must not hold a page render open indefinitely.
    signal: AbortSignal.timeout(CMS_TIMEOUT_MS),
  });
  if (res.status === 404) throw new CmsNotFoundError(url);
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    throw new Error(
      `CMS ${res.status} ${body?.error?.code ?? ""}: ${body?.error?.message ?? res.statusText}`,
    );
  }
  return body as T;
}

type ListOptions = {
  page?: number;
  limit?: number;
  tag?: string;
  category?: string;
  locale?: Language;
};

export function listPosts(opts: ListOptions = {}) {
  const params = new URLSearchParams();
  if (opts.page && opts.page > 1) params.set("page", String(opts.page));
  params.set("limit", String(opts.limit ?? 10));
  if (opts.tag) params.set("tag", opts.tag);
  if (opts.category) params.set("category", opts.category);
  if (opts.locale) params.set("locale", opts.locale);
  return cms<{ data: CmsPost[]; pagination: CmsPagination }>(`posts?${params}`);
}

/** Thai is an extra: without it, a post still shows in its other language. */
function withoutThai(error: unknown) {
  console.error("blog: could not load the Thai text", error);
  return null;
}

/** A page of posts, each in English and Thai. */
export async function listLocalizedPosts(opts: Omit<ListOptions, "locale">) {
  const [en, th] = await Promise.all([
    listPosts({ ...opts, locale: "en" }),
    listPosts({ ...opts, locale: "th" }).catch(withoutThai),
  ]);
  return {
    posts: en.data.map((post) =>
      pairLanguages(
        post,
        th?.data.find((translated) => translated.id === post.id),
      ),
    ),
    pagination: en.pagination,
  };
}

/** Every published post's slug and last edit, for the sitemap (paged at the API's 100 max). */
export async function listPostSlugs() {
  const posts: Pick<CmsPost, "slug" | "updatedAt">[] = [];
  for (let page = 1; ; page++) {
    const { data, pagination } = await cms<{
      data: Pick<CmsPost, "slug" | "updatedAt">[];
      pagination: CmsPagination;
    }>(`posts?limit=100&page=${page}&fields=updatedAt`);
    posts.push(...data);
    if (!pagination.hasNextPage) return posts;
  }
}

export async function getPost(
  slug: string,
  locale: Language,
): Promise<CmsPost | null> {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(slug)) return null;
  try {
    const { data } = await cms<{ data: CmsPost }>(
      `posts/${encodeURIComponent(slug)}?format=html&locale=${locale}`,
    );
    return data;
  } catch (error) {
    if (error instanceof CmsNotFoundError) return null;
    throw error;
  }
}

/** A post in English and Thai, or null if there is none. */
export async function getLocalizedPost(
  slug: string,
): Promise<Localized<CmsPost> | null> {
  const [en, th] = await Promise.all([
    getPost(slug, "en"),
    getPost(slug, "th").catch(withoutThai),
  ]);
  return en && pairLanguages(en, th ?? undefined);
}
