import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listLocalizedPosts } from "../../lib/cms/cms";
import BlogList from "./blog-list";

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
  const { posts, pagination } = await listLocalizedPosts({ page, limit: 10 });
  if (page > 1 && posts.length === 0) notFound();

  return <BlogList posts={posts} pagination={pagination} />;
}
