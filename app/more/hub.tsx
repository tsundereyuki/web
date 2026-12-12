"use client";

import {
  IconBook,
  IconCake,
  IconMailFilled,
  IconUsers,
} from "@tabler/icons-react";
import FitToHeight from "../components/layout/fit-to-height";
import { useSiteSettings } from "../components/settings/site-settings-provider";
import { rememberDocsReturn } from "../lib/docs-return";
import { MORE_PAGES, MORE_PATH, morePageHref } from "../lib/more-pages";
import MoreCard from "./more-card";

const ICONS = { birthday: IconCake, ask: IconMailFilled, socials: IconUsers };

/** /more: the site's other pages, plus the docs. */
export default function MoreHub() {
  const { t } = useSiteSettings();
  return (
    <FitToHeight
      className="flex min-h-0 w-full flex-1 flex-col justify-center"
      contentClassName="flex w-full flex-col items-center"
    >
      <header
        // Same width as the cards, so the heading lines up with their left edge.
        className="vt-text mb-8 w-full max-w-sm shrink-0 text-left"
        style={{ viewTransitionName: "page-header" }}
      >
        <h1
          id="more-title"
          className="text-3xl font-medium tracking-tight text-balance"
        >
          {t("More", "เพิ่มเติม")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
          {t(
            "My birthday, a question box, my socials, and the docs.",
            "วันเกิดของเรา กล่องคำถาม โซเชียล และเอกสาร",
          )}
        </p>
      </header>
      <nav aria-labelledby="more-title" className="grid w-full max-w-sm gap-3">
        {MORE_PAGES.map((page) => (
          <MoreCard
            key={page.id}
            href={morePageHref(page.id)}
            icon={ICONS[page.id]}
            title={t(page.name.en, page.name.th)}
            description={t(page.description.en, page.description.th)}
          />
        ))}
        <MoreCard
          href="/docs"
          icon={IconBook}
          title={t("Docs", "เอกสาร")}
          description={t(
            "How this site is built, and its API.",
            "วิธีสร้างเว็บนี้ และ API ของเว็บ",
          )}
          onClick={() => rememberDocsReturn(MORE_PATH)}
        />
      </nav>
    </FitToHeight>
  );
}
