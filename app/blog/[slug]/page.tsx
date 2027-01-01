import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getLocalizedPost } from "../../../lib/cms/cms";
import BlogPost from "./blog-post";

const loadPost = cache(getLocalizedPost);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  // One address serves both languages, so its metadata is in English.
  const post = (await loadPost((await params).slug))?.en;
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
  return <BlogPost post={post} />;
}
