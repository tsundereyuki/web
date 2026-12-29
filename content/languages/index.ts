import type { KnownList } from "@/components/mdx/known-list";

/**
 * The languages `<languages />` lists, in this order. `flag` is a key of
 * LANGUAGE_FLAGS (components/mdx/flag.tsx); leave it out to show no flag.
 */
export const LANGUAGES: KnownList = {
  /** Start the full list with "3 languages, "; a tag can override it. */
  showCount: true,
  unit: { one: "language", many: "languages", th: "ภาษา" },
  items: [
    { name: { en: "Thai", th: "ไทย" }, flag: "thailand" },
    { name: { en: "English", th: "อังกฤษ" }, flag: "united kingdom" },
    { name: { en: "Japanese", th: "ญี่ปุ่น" }, flag: "japan" },
  ],
};
