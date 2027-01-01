import { tabHref } from "../tabs";

/**
 * The views inside the More tab, opened with ?page=<id>
 * (e.g. /?tab=more&page=ask).
 * Listed in the order the More page shows them; New Year only in its season.
 */
export const MORE_PAGES = [
  {
    id: "newyear",
    name: { en: "New Year", th: "ปีใหม่" },
    tile: { en: "Countdown & fireworks", th: "นับถอยหลัง และพลุ" },
    meta: "Counting down to the New Year, with fireworks at midnight.",
  },
  {
    id: "birthday",
    name: { en: "Birthday", th: "วันเกิด" },
    tile: { en: "Countdown & wishes", th: "นับถอยหลัง และคำอวยพร" },
    meta: "Counting down to Yuki’s next birthday on December 31.",
  },
  {
    id: "ask",
    name: { en: "Ask", th: "ถามเรา" },
    tile: { en: "Anonymous questions", th: "คำถามแบบไม่ระบุชื่อ" },
    meta: "Send me an anonymous question.",
  },
  {
    id: "socials",
    name: { en: "Socials", th: "โซเชียล" },
    tile: { en: "Around the web", th: "ช่องทางติดตามเรา" },
    meta: "Where to find Yuki around the web.",
  },
] as const;

export type MorePageId = (typeof MORE_PAGES)[number]["id"];

export const MORE_HREF = tabHref("more");

export function morePageHref(id: MorePageId) {
  return `${MORE_HREF}&page=${id}`;
}

/** The view a ?page value names, or undefined for the More hub. */
export function findMorePage(id: string | string[] | null | undefined) {
  return typeof id === "string"
    ? MORE_PAGES.find((page) => page.id === id)
    : undefined;
}

/** Order of the hub and its views, for picking a slide direction. */
export function morePageIndex(id: string | undefined) {
  return id ? MORE_PAGES.findIndex((page) => page.id === id) + 1 : 0;
}
