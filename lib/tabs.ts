/**
 * The site's top-level pages all live at / and are picked with ?tab=<id>
 * (e.g. /?tab=dev). Listed in navbar order, left to right.
 */
export const TABS = ["home", "profile", "dev", "more"] as const;

export type TabId = (typeof TABS)[number];

export function tabHref(tab: TabId) {
  return tab === "home" ? "/" : `/?tab=${tab}`;
}

/** The tab a ?tab value names; anything unknown is Home. */
export function findTab(value: string | string[] | null | undefined): TabId {
  return typeof value === "string" &&
    (TABS as readonly string[]).includes(value)
    ? (value as TabId)
    : "home";
}

/** Navbar position of a tab, for picking a slide direction. */
export function tabIndex(tab: TabId) {
  return TABS.indexOf(tab);
}
