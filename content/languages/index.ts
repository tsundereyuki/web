import type { KnownList } from "@/components/mdx/known-list";

/**
 * The languages `<languages />` lists, in this order. Write any language's
 * name and its flag is found; for another flag, give a two-letter country
 * code: `{ name: "English", flag: "GB" }`.
 */
export const LANGUAGES: KnownList = {
  /** Start the full list with "3 languages, "; a tag can override it. */
  showCount: true,
  unit: { one: "language", many: "languages", th: "ภาษา" },
  items: ["Thai", "English", "Japanese"],
  /** The ones still being studied: `<languages studying />`. Empty shows nothing. */
  studying: [],
};
