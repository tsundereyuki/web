import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { formatPostDate, getPost } from "../../../lib/cms";
import styles from "../blog.module.css";

const loadPost = cache(getPost);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const post = await loadPost((await params).slug);
  if (!post) return { title: "Not found" };
  const image = post.seo?.image ?? post.featuredImage;
  const og = image?.sizes?.og ?? image;
  return {
    title: post.seo?.title ?? post.title,
    description: post.seo?.description ?? post.excerpt ?? undefined,
    alternates: { canonical: post.seo?.canonicalUrl ?? `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: og ? [{ url: og.url }] : undefined,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const post = await loadPost((await params).slug);
  if (!post) notFound();
  const cover = post.featuredImage;
  const coverSrc = cover?.sizes?.large ?? cover;

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-16">
      <Link
        href="/blog"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← Blog
      </Link>
      <header className="mt-6 mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">{post.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          <time dateTime={post.publishedAt}>
            {formatPostDate(post.publishedAt)}
          </time>
          {post.readingTime ? ` · ${post.readingTime} min read` : null}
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
        className={styles.prose}
        // HTML is rendered and escaped server-side by the CMS.
        dangerouslySetInnerHTML={{ __html: post.contentHtml ?? "" }}
      />
    </main>
  );
}
