import { defineI18n } from "fumadocs-core/i18n";

/**
 * Docs languages (Fumadocs i18n). English stays at /docs and Thai lives at
 * /th/docs. A page written as `page.th.mdx` (and `meta.th.json`) is the Thai
 * version; pages without one fall back to English.
 */
export const i18n = defineI18n({
  defaultLanguage: "en",
  languages: ["en", "th"],
  hideLocale: "default-locale",
});

export type DocsLanguage = (typeof i18n.languages)[number];

/** The docs home for a language: /docs, or /th/docs. */
export function docsHome(lang: string) {
  return lang === i18n.defaultLanguage ? "/docs" : `/${lang}/docs`;
}

/** Whether a public path is a docs page, in any language. */
export function isDocsPath(path: string) {
  return i18n.languages.some((lang) => {
    const home = docsHome(lang);
    return path === home || path.startsWith(`${home}/`);
  });
}
