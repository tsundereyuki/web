"use client";

import { Fragment, type ComponentType, type CSSProperties } from "react";
import { useOptionalSiteSettings } from "@/components/settings/site-settings-provider";
import { LANGUAGES } from "@/content/languages";
import { PROGRAMMING_LANGUAGES } from "@/content/proglangs";
import { FlagGraphic, LANGUAGE_FLAGS } from "./flag";

type KnownItem = {
  /** Its name, or one per site language. */
  name: string | { en: string; th: string };
  /** A key of LANGUAGE_FLAGS, whose flag goes before the name. */
  flag?: string;
  /** A logo component, shown before the name. */
  logo?: ComponentType<{ title?: string; style?: CSSProperties }>;
};

export type KnownList = {
  /** Whether the full list starts with how many there are. */
  showCount: boolean;
  /** What is counted. */
  unit: { one: string; many: string; th: string };
  items: KnownItem[];
};

export type KnownListProps = {
  /** Only these, by name, separated by commas: `set="Thai, English"`. */
  set?: string;
  /** Show the total; by default the full list follows its file's `showCount`. */
  count?: boolean;
  /** Leave the total out. */
  noCount?: boolean;
};

const namesOf = ({ name }: KnownItem) =>
  typeof name === "string" ? [name] : [name.en, name.th];

/** The items `set` names, in the order it names them; unknown ones are skipped. */
function pick(items: KnownItem[], set: string) {
  const found = set.split(",").flatMap((part) => {
    const asked = part.trim().toLowerCase();
    return (
      items.find((item) =>
        namesOf(item).some((name) => name.toLowerCase() === asked),
      ) ?? []
    );
  });
  return [...new Set(found)];
}

function Item({ item, thai }: { item: KnownItem; thai: boolean }) {
  const flag = item.flag ? LANGUAGE_FLAGS[item.flag] : undefined;
  const Logo = item.logo;
  const { name } = item;
  return (
    <span className="whitespace-nowrap" data-known-item={namesOf(item)[0]}>
      {flag && (
        <>
          <FlagGraphic
            stripes={flag.stripes}
            overlay={flag.overlay}
            name={item.flag!}
          />{" "}
        </>
      )}
      {Logo && (
        <>
          <Logo
            title=""
            style={{ display: "inline-block", verticalAlign: "-0.125em" }}
          />{" "}
        </>
      )}
      {typeof name === "string" ? name : thai ? name.th : name.en}
    </span>
  );
}

function Known({
  list,
  set,
  count,
  noCount = false,
}: KnownListProps & { list: KnownList }) {
  const thai = useOptionalSiteSettings()?.language === "th";
  const items = set === undefined ? list.items : pick(list.items, set);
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
        <Fragment key={namesOf(item)[0]}>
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
 * just that one; `noCount` and `count` turn the total off and on.
 */
export function Languages(props: KnownListProps) {
  return <Known {...props} list={LANGUAGES} />;
}

/** `<proglang />`: the same for content/proglangs/index.ts, with logos. */
export function Proglang(props: KnownListProps) {
  return <Known {...props} list={PROGRAMMING_LANGUAGES} />;
}
