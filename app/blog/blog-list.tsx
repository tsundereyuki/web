"use client";

import Link from "next/link";
import LocalizedMdx from "../../components/settings/localized-mdx";
import { useSiteSettings } from "../../components/settings/site-settings-provider";
import {
  formatPostDate,
  formatReadingTime,
  inLanguage,
  servedLanguage,
  type Localized,
} from "../../lib/cms/blog";
import type { CmsPagination, CmsPost } from "../../lib/cms/cms";

/** /blog in the site's language; posts without a translation keep their own. */
export default function BlogList({
  posts,
  pagination,
}: {
  posts: Localized<CmsPost>[];
  pagination: CmsPagination;
}) {
  const { language, t } = useSiteSettings();
  const { page } = pagination;

  return (
    // Centred between the top of the frame and the navbar; longer lists scroll.
    <main className="mx-auto flex min-h-[calc(100svh-var(--header-space)-var(--footer-space))] w-full max-w-xl flex-col justify-center px-5 py-8">
      <h1 className="mb-1.5 text-2xl font-semibold tracking-tight">
        {t("Blog", "บล็อก")}
      </h1>
      <p className="mb-6 text-sm text-muted-foreground">
        <LocalizedMdx page="blog" />
      </p>

      {posts.length === 0 ? (
        <p className="text-muted-foreground">
          {t("Nothing here yet.", "ยังไม่มีอะไรที่นี่")}
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {posts.map((localized) => {
            const post = inLanguage(localized, language);
            const lang = servedLanguage(post, language);
            return (
              <li key={post.id}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="block rounded-2xl border glass p-4 transition-colors hover:bg-(--glass-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <h2 lang={lang} className="text-base font-medium">
                    {post.title}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <time dateTime={post.publishedAt}>
                      {formatPostDate(post.publishedAt, language)}
                    </time>
                    {post.readingTime
                      ? ` · ${formatReadingTime(post.readingTime, language)}`
                      : null}
                  </p>
                  {post.excerpt ? (
                    <p
                      lang={lang}
                      className="mt-1.5 text-[13px] text-muted-foreground"
                    >
                      {post.excerpt}
                    </p>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {pagination.totalPages > 1 ? (
        <nav
          className="mt-6 flex justify-between text-sm"
          aria-label={t("Pagination", "เลขหน้า")}
        >
          {pagination.hasPrevPage ? (
            <Link href={page === 2 ? "/blog" : `/blog?page=${page - 1}`}>
              ← {t("Newer", "ใหม่กว่า")}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground">
            {page} / {pagination.totalPages}
          </span>
          {pagination.hasNextPage ? (
            <Link href={`/blog?page=${page + 1}`}>
              {t("Older", "เก่ากว่า")} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </main>
  );
}
