import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPostDate, listPosts } from "../../lib/cms";
import LocalizedMdx from "../../components/settings/localized-mdx";

export const metadata: Metadata = {
  title: "Blog",
  description: "Writings by Yuki.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = Math.max(
    1,
    Number.parseInt((await searchParams).page ?? "1") || 1,
  );
  const { data: posts, pagination } = await listPosts({ page, limit: 10 });
  if (page > 1 && posts.length === 0) notFound();

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-16">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight">Blog</h1>
      <p className="mb-10 text-muted-foreground">
        <LocalizedMdx page="blog" />
      </p>

      {posts.length === 0 ? (
        <p className="text-muted-foreground">Nothing here yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {posts.map((post) => (
            <li key={post.id}>
              <Link
                href={`/blog/${post.slug}`}
                className="block rounded-2xl border bg-card/60 p-5 transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <h2 className="text-lg font-medium">{post.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  <time dateTime={post.publishedAt}>
                    {formatPostDate(post.publishedAt)}
                  </time>
                  {post.readingTime ? ` · ${post.readingTime} min read` : null}
                </p>
                {post.excerpt ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {post.excerpt}
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pagination.totalPages > 1 ? (
        <nav
          className="mt-10 flex justify-between text-sm"
          aria-label="Pagination"
        >
          {pagination.hasPrevPage ? (
            <Link href={page === 2 ? "/blog" : `/blog?page=${page - 1}`}>
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground">
            {pagination.page} / {pagination.totalPages}
          </span>
          {pagination.hasNextPage ? (
            <Link href={`/blog?page=${page + 1}`}>Older →</Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </main>
  );
}
