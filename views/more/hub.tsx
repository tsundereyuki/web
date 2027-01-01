"use client";

import { useSyncExternalStore } from "react";
import FitToHeight from "../../components/layout/fit-to-height";
import { useSiteSettings } from "../../components/settings/site-settings-provider";
import { rememberDocsReturn } from "../../lib/docs/docs-return";
import { docsHome } from "../../lib/i18n/i18n";
import { MORE_PAGES, MORE_HREF, morePageHref } from "../../lib/more/more-pages";
import { isNewYearSeason } from "../../lib/more/newyear";
import MoreTile from "./more-tile";
import { AskArt, CakeArt, DocsArt, RocketArt, SocialsArt } from "./tile-art";

const ART = {
  newyear: <RocketArt />,
  birthday: <CakeArt />,
  ask: <AskArt />,
  socials: <SocialsArt />,
};

/** Checks again each minute and on return, so an open tab keeps up. */
function subscribeSeason(update: () => void) {
  const timer = window.setInterval(update, 60_000);
  document.addEventListener("visibilitychange", update);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", update);
  };
}

/** /more: the site's other pages, plus the docs, as a grid of tiles. */
export default function MoreHub({
  initialNewYear,
}: {
  /** Whether it was New Year season on the server, for a matching first render. */
  initialNewYear: boolean;
}) {
  const { language, t } = useSiteSettings();
  const newYear = useSyncExternalStore(
    subscribeSeason,
    () => isNewYearSeason(Date.now()),
    () => initialNewYear,
  );
  const pages = MORE_PAGES.filter((page) => page.id !== "newyear" || newYear);
  return (
    <FitToHeight
      className="flex min-h-0 w-full flex-1 flex-col justify-center"
      contentClassName="flex w-full flex-col items-center"
    >
      <h1 id="more-title" className="sr-only">
        {t("More", "เพิ่มเติม")}
      </h1>
      <nav
        aria-labelledby="more-title"
        className="grid w-full max-w-lg grid-cols-2 gap-2"
      >
        {pages.map((page) => (
          <MoreTile
            key={page.id}
            href={morePageHref(page.id)}
            // A fifth tile, so it takes a row of its own.
            wide={page.id === "newyear"}
            art={ART[page.id]}
            title={t(page.name.en, page.name.th)}
            description={t(page.tile.en, page.tile.th)}
          />
        ))}
        <MoreTile
          href={docsHome(language)}
          art={<DocsArt />}
          title={t("Docs", "เอกสาร")}
          description={t("Guides & the API", "คู่มือ และ API")}
          onClick={() => rememberDocsReturn(MORE_HREF)}
        />
      </nav>
    </FitToHeight>
  );
}
