import { PAGES } from "@/components/mdx/page-link";
import { DERES } from "@/components/mdx/deres";
import { IDENTITIES } from "@/components/mdx/identities";
import { ALL_LANGUAGES } from "@/generated/languages";
import { ALL_PROGRAMMING_LANGUAGES } from "@/generated/proglangs";
import { NAMED_COLORS } from "@/components/mdx/color";

export type Kind = "tag" | "attribute" | "value" | "snippet" | "word";

/**
 * One suggestion. `insert` replaces the typed word; in it, `${…}` marks text
 * selected after inserting (the first one) and `$0` where the caret goes.
 */
export type Completion = {
  label: string;
  kind: Kind;
  detail?: string;
  insert: string;
};

/** The suggestions for the text before the caret, and where they apply. */
export type Suggest = { from: number; query: string; items: Completion[] };

const identities = Object.keys(IDENTITIES);
const colors = Object.keys(NAMED_COLORS);

export const TAGS: Completion[] = [
  {
    label: "color",
    kind: "tag",
    detail: "colored text",
    insert: "<color ${pink}>$0</color>",
  },
  {
    label: "lgbtq",
    kind: "tag",
    detail: "identity term",
    insert: "<lgbtq ${nonbinary} />",
  },
  {
    label: "dere",
    kind: "tag",
    detail: "anime dere type",
    insert: "<dere ${tsundere} />",
  },
  {
    label: "Flag",
    kind: "tag",
    detail: "pride flag",
    insert: "<Flag ${nonbinary} />",
  },
  {
    label: "Game",
    kind: "tag",
    detail: "game card",
    insert: '<Game name="${Celeste}" />',
  },
  {
    label: "Location",
    kind: "tag",
    detail: "place, opens a map",
    insert: '<Location province="${Bangkok}" country="Thailand" />',
  },
  {
    label: "names",
    kind: "tag",
    detail: "other names dialog",
    insert: "<names />",
  },
  {
    label: "page",
    kind: "tag",
    detail: "link to a page, with its icon",
    insert: "<page ${dev} />",
  },
  {
    label: "languages",
    kind: "tag",
    detail: "languages I know, with flags",
    insert: "<languages />",
  },
  {
    label: "proglang",
    kind: "tag",
    detail: "programming languages I know",
    insert: "<proglang />",
  },
  {
    label: "Time",
    kind: "tag",
    detail: "live clock",
    insert: '<Time zone="${Asia/Bangkok}" />',
  },
];

const attr = (name: string, detail: string): Completion => ({
  label: name,
  kind: "attribute",
  detail,
  insert: `${name}="\${}"`,
});
const flagWord =
  (detail: string) =>
  (name: string): Completion => ({
    label: name,
    kind: "value",
    detail,
    insert: name,
  });
const STATIC: Completion = {
  label: "static",
  kind: "attribute",
  detail: "no motion",
  insert: "static",
};

const COUNTS: Completion[] = [
  {
    label: "count",
    kind: "attribute",
    detail: "show the total",
    insert: "count",
  },
  {
    label: "noCount",
    kind: "attribute",
    detail: "hide the total",
    insert: "noCount",
  },
  {
    label: "studying",
    kind: "attribute",
    detail: "the ones being studied",
    insert: "studying",
  },
];
const setOf = (names: string[]): Completion[] =>
  names.map((name) => ({
    label: `set="${name}"`,
    kind: "attribute",
    detail: "only this one",
    insert: `set="${name}"`,
  }));

/** The attributes (and bare-word props) each tag takes. */
const ATTRIBUTES: Record<string, Completion[]> = {
  color: [
    ...colors.map(flagWord("named color")),
    ...identities.map(flagWord("gradient preset")),
    attr("value", "any CSS color"),
    attr("gradient", "two or more colors"),
    attr("direction", "right, down-right, 45…"),
    attr("preset", "identity gradient"),
    STATIC,
  ],
  lgbtq: [
    ...identities.map(flagWord("identity")),
    attr("name", "identity"),
    STATIC,
  ],
  dere: [
    ...Object.keys(DERES).map(flagWord("dere type")),
    attr("type", "dere type"),
    STATIC,
  ],
  Flag: [...identities.map(flagWord("identity")), attr("name", "identity")],
  Game: [attr("name", "game title"), attr("steam", "Steam app id")],
  Location: [attr("province", "province or city"), attr("country", "country")],
  Time: [attr("zone", "IANA time zone")],
  languages: [...COUNTS, ...setOf(ALL_LANGUAGES.map((row) => row[1]))],
  proglang: [
    ...COUNTS,
    ...setOf(ALL_PROGRAMMING_LANGUAGES.map((row) => row[0])),
  ],
  names: [attr("list", "name list id")],
  page: Object.keys(PAGES).map(flagWord("page")),
};

/** Markdown snippets, offered while typing a word, like VS Code's. */
const SNIPPETS: Completion[] = [
  {
    label: "link",
    kind: "snippet",
    detail: "[text](url)",
    insert: "[${text}](url)",
  },
  { label: "bold", kind: "snippet", detail: "**text**", insert: "**${text}**" },
  { label: "italic", kind: "snippet", detail: "*text*", insert: "*${text}*" },
  { label: "code", kind: "snippet", detail: "`code`", insert: "`${code}`" },
  {
    label: "codeblock",
    kind: "snippet",
    detail: "```fenced```",
    insert: "```\n${code}\n```",
  },
  {
    label: "heading",
    kind: "snippet",
    detail: "## heading",
    insert: "## ${Heading}",
  },
  { label: "quote", kind: "snippet", detail: "> quote", insert: "> ${quote}" },
  {
    label: "image",
    kind: "snippet",
    detail: "![alt](url)",
    insert: "![${alt}](url)",
  },
];

/**
 * Fuzzy match like VS Code: every query letter in order, case-insensitive.
 * Returns the matched indexes (for highlighting) and a score, or null.
 */
export function fuzzy(label: string, query: string) {
  const hits: number[] = [];
  const lower = label.toLowerCase();
  let at = 0;
  let score = 0;
  for (const char of query.toLowerCase()) {
    const found = lower.indexOf(char, at);
    if (found < 0) return null;
    // Consecutive letters and a match at the start weigh more.
    score += found === at ? 2 : 1;
    if (found === 0) score += 3;
    hits.push(found);
    at = found + 1;
  }
  return { hits, score: score - label.length * 0.01 };
}

function rank(items: Completion[], query: string, limit = 12) {
  return items
    .map((item) => ({ item, match: fuzzy(item.label, query) }))
    .filter((entry) => entry.match && entry.item.label !== query)
    .sort((a, b) => b.match!.score - a.match!.score)
    .slice(0, limit)
    .map((entry) => entry.item);
}

/** Words of the document, VS Code's word-based suggestions. */
function documentWords(text: string, skipAt: number) {
  const words = new Set<string>();
  for (const match of text.matchAll(/[\p{L}\p{N}_-]{3,}/gu))
    if (match.index + match[0].length !== skipAt) words.add(match[0]);
  return [...words].map((word): Completion => ({
    label: word,
    kind: "word",
    insert: word,
  }));
}

/**
 * What to suggest at `caret`. `forced` (Ctrl+Space) shows suggestions even
 * before anything is typed.
 */
export function suggest(
  text: string,
  caret: number,
  forced = false,
): Suggest | null {
  const before = text.slice(0, caret);

  // A tag name right after "<".
  const tag = /<([A-Za-z]*)$/.exec(before);
  if (tag) {
    const items = rank(TAGS, tag[1]);
    return items.length
      ? { from: caret - tag[0].length, query: tag[0], items }
      : null;
  }

  // An attribute inside an open tag, outside any quotes.
  const open = /<([A-Za-z]+)\s(?:[^<>"]|"[^"]*")*?([A-Za-z]*)$/.exec(before);
  if (open && ATTRIBUTES[open[1]]) {
    const query = open[2];
    if (!query && !forced && !/\s$/.test(before)) return null;
    const items = rank(ATTRIBUTES[open[1]], query, 50);
    return items.length ? { from: caret - query.length, query, items } : null;
  }

  // A word: snippets, then the document's own words.
  const word = /[\p{L}\p{N}_-]*$/u.exec(before)![0];
  if (word.length < 2 && !forced) return null;
  const items = [
    ...rank(SNIPPETS, word, 4),
    ...rank(documentWords(text, caret), word, 8),
  ];
  return items.length
    ? { from: caret - word.length, query: word, items }
    : null;
}

/** The text to insert, and the selection after it, relative to its start. */
export function expand(insert: string) {
  const placeholder = /\$\{([^}]*)\}/.exec(insert);
  if (placeholder) {
    const text = insert
      .replace(placeholder[0], placeholder[1])
      .replace("$0", "");
    const start = placeholder.index;
    return { text, start, end: start + placeholder[1].length };
  }
  const cursor = insert.indexOf("$0");
  const text = insert.replace("$0", "");
  const at = cursor < 0 ? text.length : cursor;
  return { text, start: at, end: at };
}
