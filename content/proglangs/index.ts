import type { KnownList } from "@/components/mdx/known-list";

/**
 * The programming languages `<proglang />` lists, in this order. Write a name
 * and its logo is found; one without a logo shows its name, or give it a file
 * in public/: `{ name: "Mine", logo: "/logos/mine.svg" }`.
 */
export const PROGRAMMING_LANGUAGES: KnownList = {
  /** Start the full list with "2 programming languages, "; a tag can override it. */
  showCount: true,
  unit: {
    one: "programming language",
    many: "programming languages",
    th: "ภาษาโปรแกรม",
  },
  items: ["TypeScript", "Python"],
  /** The ones still being studied: `<proglang studying />`. Empty shows nothing. */
  studying: [],
};
