import type { ComponentProps, ReactNode } from "react";
import IntentLink from "@/components/layout/intent-link";
import Color from "./color";
import Dere from "./dere";
import Flag from "./flag";
import Game from "./game";
import { Languages, Proglang } from "./known-list";
import Lgbtq from "./lgbtq";
import Location from "./location";
import Names from "./names";
import PageLink from "./page-link";
import Time from "./time";

/** The custom tags of all the site's markdown: page text, the profile and docs. */
export const siteMdxComponents = {
  // `<color>` is renamed to `<Color>` at compile time (see remark-color-tag).
  Color,
  // `<Flag nonbinary />`, `<Flag genderfluid />`: small inline pride flags.
  Flag,
  // `<lgbtq />`, `<lgbtq nonbinary />`, `<lgbtq gender="genderfluid" />`: a
  // flag and its identity's name in its colors (renamed like `<color>`).
  Lgbtq,
  // `<dere tsundere />`, `<dere type="yandere" />`: a dere type from anime with
  // its heart, opening what it means (renamed like `<color>`).
  Dere,
  // `<Game name="Celeste" />`, `<Game steam="504230" />`: a game's icon and
  // name, opening its info from IGDB, RAWG and Steam.
  Game,
  // `<Location province="Chiang Mai" country="Thailand" />`: a Google Maps link.
  Location,
  // `<Time />`, `<Time zone="Asia/Tokyo" />`: a live HH:MM:ss clock; click to hide the seconds.
  Time,
  // `<names />`, `<names list="friends" />`, `<names>text</names>`: opens a
  // dialog of other names from content/names/index.ts (renamed like `<color>`).
  Names,
  // `<languages />`, `<languages set="Thai" />`, `<languages noCount />`: the
  // languages in content/languages, with flags (renamed like `<color>`).
  Languages,
  // `<proglang />`: the same for content/proglangs, with logos.
  Proglang,
  // `<page dev />`, `<page name="blog" />`, `<page dev>text</page>`: a link to
  // one of the site's pages with its icon (renamed like `<color>`).
  PageLink,
  // Internal links keep client-side navigation and intent prefetching.
  a: ({ href = "", ...props }: ComponentProps<"a">) =>
    href.startsWith("/") ? (
      <IntentLink href={href} {...props} />
    ) : (
      <a href={href} {...props} />
    ),
};

/**
 * Markdown that sits inside an existing <p> (the home bio): paragraphs can't
 * nest there, so each one becomes a block <span>. A blank line in the source
 * still starts a new line, as in normal markdown.
 */
export const inlineMdxComponents = {
  ...siteMdxComponents,
  p: ({ children }: { children?: ReactNode }) => (
    <span className="block" data-md-paragraph>
      {children}
    </span>
  ),
};
