"use client";

import { Fragment } from "react";
import Image from "next/image";
import { useOptionalSiteSettings } from "@/components/settings/site-settings-provider";
import { LANGUAGES } from "@/content/languages";
import { PROGRAMMING_LANGUAGES } from "@/content/proglangs";
import { ALL_LANGUAGES } from "@/generated/languages";
import { ALL_PROGRAMMING_LANGUAGES } from "@/generated/proglangs";

type KnownItem = {
  name: { en: string; th: string };
  /** The flag or logo before the name: a file in public/. */
  picture?: string;
  /** Other names `set` finds it by. */
  aliases?: string[];
};

/**
 * A name is enough: its flag or logo is looked up. An object sets its own,
 * for a language's other flag (`{ name: "English", flag: "GB" }`, any
 * two-letter country code) or one that isn't in the tables
 * (`{ name: "Mine", logo: "/logos/mine.svg" }`).
 */
export type KnownEntry =
  | string
  | {
      name: string;
      /** Its Thai name, when it isn't in the tables. */
      th?: string;
      flag?: string;
      logo?: string;
    };

export type KnownList = {
  /** Whether the full list starts with how many there are. */
  showCount: boolean;
  /** What is counted. */
  unit: { one: string; many: string; th: string };
  /** The ones already known. */
  items: KnownEntry[];
  /** The ones being studied, for `studying`. */
  studying: KnownEntry[];
};

export type KnownListProps = {
  /** Only these, by name, separated by commas: `set="Thai, Korean"`. */
  set?: string;
  /** Show the total; by default the full list follows its file's `showCount`. */
  count?: boolean;
  /** Leave the total out. */
  noCount?: boolean;
  /** List the ones being studied instead; `studying="true"` works too. */
  studying?: boolean | "true" | "false";
};

const flagFile = (country: string) => `/flags/${country.toUpperCase()}.svg`;

const LANGUAGE_TABLE = ALL_LANGUAGES.map(
  ([code, en, th, country]): KnownItem => ({
    name: { en, th },
    picture: country ? flagFile(country) : undefined,
    aliases: [code],
  }),
);
const PROGRAMMING_TABLE = ALL_PROGRAMMING_LANGUAGES.map(
  ([name, logo, ...aliases]): KnownItem => ({
    name: { en: name, th: name },
    picture: `/proglang/${logo}.svg`,
    aliases,
  }),
);

function find(items: KnownItem[], asked: string) {
  const key = asked.trim().toLowerCase();
  return items.find(({ name, aliases = [] }) =>
    [name.en, name.th, ...aliases].some((text) => text.toLowerCase() === key),
  );
}

/** An entry with its names and picture; one in no table is just its name. */
function resolve(table: KnownItem[], entry: KnownEntry): KnownItem {
  const { name, th, flag, logo } =
    typeof entry === "string" ? ({ name: entry } as const) : entry;
  const known = find(table, name);
  return {
    name: known?.name ?? { en: name.trim(), th: th ?? name.trim() },
    picture: (flag ? flagFile(flag) : logo) ?? known?.picture,
    aliases: known?.aliases,
  };
}

/** What `set` names, in its order; the list's own entries come first. */
function pick(own: KnownItem[], table: KnownItem[], set: string) {
  const items = set
    .split(",")
    .filter((name) => name.trim())
    .map((name) => find(own, name) ?? resolve(table, name));
  return items.filter(
    (item, index) =>
      items.findIndex((other) => other.name.en === item.name.en) === index,
  );
}

function Item({ item, thai }: { item: KnownItem; thai: boolean }) {
  const flag = item.picture?.startsWith("/flags/");
  return (
    <span className="whitespace-nowrap" data-known-item={item.name.en}>
      {item.picture && (
        <>
          <Image
            src={item.picture}
            alt=""
            width={flag ? 18 : 16}
            height={flag ? 12 : 16}
            style={{
              display: "inline-block",
              width: flag ? "1.35em" : "1em",
              height: flag ? "0.9em" : "1em",
              margin: 0,
              verticalAlign: flag ? "-0.1em" : "-0.125em",
              // Dark flags would vanish into the black page without an edge.
              ...(flag && {
                borderRadius: "2px",
                outline:
                  "1px solid color-mix(in srgb, currentColor 25%, transparent)",
                outlineOffset: "-0.5px",
              }),
            }}
          />{" "}
        </>
      )}
      {thai ? item.name.th : item.name.en}
    </span>
  );
}

function Known({
  list,
  table,
  set,
  count,
  noCount = false,
  studying = false,
}: KnownListProps & { list: KnownList; table: KnownItem[] }) {
  const thai = useOptionalSiteSettings()?.language === "th";
  const entries =
    studying === true || studying === "true" ? list.studying : list.items;
  const own = entries.map((entry) => resolve(table, entry));
  const items = set === undefined ? own : pick(own, table, set);
  if (!items.length) return null;
  const counted = !noCount && (count ?? (set === undefined && list.showCount));
  const { unit } = list;
  const total = thai
    ? `${items.length} ${unit.th} ได้แก่ `
    : `${items.length} ${items.length === 1 ? unit.one : unit.many}, `;
  // Thai separates with spaces and writes "และ" against the next word.
  const comma = thai ? " " : ", ";
  const and = thai ? " และ" : " and ";
  return (
    <>
      {counted && total}
      {items.map((item, index) => (
        <Fragment key={item.name.en}>
          {index > 0 && (index === items.length - 1 ? and : comma)}
          <Item item={item} thai={thai} />
        </Fragment>
      ))}
    </>
  );
}

/**
 * `<languages />`: "3 languages, Thai, English and Japanese", each with its
 * flag, from content/languages/index.ts. `<languages set="Thai" />` shows
 * just that one, and any language works there, listed or not; `noCount` and `count` turn the total off and on;
 * `studying` lists the ones being studied instead.
 */
export function Languages(props: KnownListProps) {
  return <Known {...props} list={LANGUAGES} table={LANGUAGE_TABLE} />;
}

/** `<proglang />`: the same for content/proglangs/index.ts, with logos. */
export function Proglang(props: KnownListProps) {
  return (
    <Known {...props} list={PROGRAMMING_LANGUAGES} table={PROGRAMMING_TABLE} />
  );
}
