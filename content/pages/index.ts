import type { MDXProps } from "mdx/types";
import type { ComponentType } from "react";
import BlogEn from "./blog/en.mdx";
import BlogTh from "./blog/th.mdx";
import CollectionsEn from "./collections/en.mdx";
import CollectionsTh from "./collections/th.mdx";
import HomeEn from "./home/en.mdx";
import HomeTh from "./home/th.mdx";

type Mdx = ComponentType<MDXProps>;

/** Each page's text, one MDX file per language: content/pages/<page>/<lang>.mdx. */
export const PAGE_TEXT = {
  home: { en: HomeEn, th: HomeTh },
  blog: { en: BlogEn, th: BlogTh },
  collections: { en: CollectionsEn, th: CollectionsTh },
} satisfies Record<string, { en: Mdx; th: Mdx }>;

export type PageTextId = keyof typeof PAGE_TEXT;
