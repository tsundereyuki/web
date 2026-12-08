import { plugin } from "bun";
import { compile } from "@mdx-js/mdx";
import { remarkColorTag } from "../../app/lib/mdx/remark-color-tag.ts";

// Bun has no MDX loader; compile .mdx imports in tests the way the site does.
plugin({
  name: "mdx",
  setup(build) {
    build.onLoad({ filter: /\.mdx$/ }, async ({ path }) => ({
      contents: String(
        await compile(await Bun.file(path).text(), {
          remarkPlugins: [remarkColorTag],
        }),
      ),
      loader: "js",
    }));
  },
});
