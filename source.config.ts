import { defineConfig } from "fumadocs-mdx/config";
import { remarkColorTag } from "./app/lib/mdx/remark-color-tag";

// Applies to the docs collection and to standalone MDX such as the home bio.
export default defineConfig({
  mdxOptions: {
    remarkPlugins: (plugins) => [...plugins, remarkColorTag],
  },
});
