import { defineConfig } from "fumadocs-mdx/config";
import { remarkColorTag } from "./lib/mdx/remark-color-tag";
import { remarkPageHeadings } from "./lib/mdx/remark-page-headings";

// Applies to the docs collection and to standalone MDX such as the home bio.
export default defineConfig({
  mdxOptions: {
    remarkPlugins: (plugins) => [
      ...plugins,
      remarkColorTag,
      remarkPageHeadings,
    ],
  },
});
