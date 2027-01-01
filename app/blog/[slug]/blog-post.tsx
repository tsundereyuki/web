"use client";

import Link from "next/link";
import { useSiteSettings } from "../../../components/settings/site-settings-provider";
import {
  formatPostDate,
  formatReadingTime,
  inLanguage,
  servedLanguage,
  type Localized,
} from "../../../lib/cms/blog";
import type { CmsPost } from "../../../lib/cms/cms";
import styles from "../blog.module.css";

/** A post in the site's language, or in its own if it isn't translated. */
export default function BlogPost({ post: all }: { post: Localized<CmsPost> }) {
  const { language, t } = useSiteSettings();
  const post = inLanguage(all, language);
  const lang = servedLanguage(post, language);
  const cover = post.featuredImage;
  const coverSrc = cover?.sizes?.large ?? cover;

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-16">
      <Link
        href="/blog"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← {t("Blog", "บล็อก")}
      </Link>
      <header className="mt-6 mb-8">
        <h1 lang={lang} className="text-3xl font-semibold tracking-tight">
          {post.title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          <time dateTime={post.publishedAt}>
            {formatPostDate(post.publishedAt, language)}
          </time>
          {post.readingTime
            ? ` · ${formatReadingTime(post.readingTime, language)}`
            : null}
        </p>
        {post.tags.length ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <li
                key={tag.id}
                className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground"
              >
                #{tag.name}
              </li>
            ))}
          </ul>
        ) : null}
      </header>
      {coverSrc?.url ? (
        // eslint-disable-next-line @next/next/no-img-element -- CMS image, already resized
        <img
          src={coverSrc.url}
          alt={cover?.alt ?? ""}
          width={coverSrc.width ?? undefined}
          height={coverSrc.height ?? undefined}
          className="mb-8 h-auto w-full rounded-2xl border"
        />
      ) : null}
      <article
        lang={lang}
        className={styles.prose}
        // HTML is rendered and escaped server-side by the CMS.
        dangerouslySetInnerHTML={{ __html: post.contentHtml ?? "" }}
      />
    </main>
  );
}
