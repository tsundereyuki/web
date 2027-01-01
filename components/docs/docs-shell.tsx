"use client";

import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type * as PageTree from "fumadocs-core/page-tree";
import { BrandGithubIcon } from "@curet/icons";
import { DocsLayout } from "fumadocs-ui/layouts/docs";
import DocsBackButton from "./docs-back-button";
import { siteHref } from "@/lib/docs/docs-host";
import { resolveDocsReturn } from "@/lib/docs/docs-return";
import { docsHome } from "@/lib/i18n/i18n";
import { rememberLanguage } from "@/components/settings/site-settings-provider";
import {
  markSection,
  sectionEntryDirection,
} from "@/lib/transitions/section-transition";

const noopSubscribe = () => () => {};

export default function DocsShell({
  tree,
  lang,
  children,
}: {
  tree: PageTree.Root;
  /** The docs language, from the /th/docs-style URL. */
  lang: string;
  children: ReactNode;
}) {
  // The referrer never changes during a visit, so there is nothing to subscribe to.
  // The server snapshot keeps hydration on "/" until the browser value is known.
  const backHref = useSyncExternalStore(
    noopSubscribe,
    () =>
      siteHref(
        resolveDocsReturn(document.referrer, window.location.origin, "/"),
        window.location,
      ),
    () => "/",
  );
  const homeHref = useSyncExternalStore(
    noopSubscribe,
    () => siteHref("/", window.location),
    () => "/",
  );

  // Coming from the site, slide the docs in from the right, matching the site's
  // own page transitions. The Web Animations API runs it on the compositor and leaves no transform behind.
  const th = lang === "th";
  const [direction] = useState(() => sectionEntryDirection("docs"));
  // Reading the docs in a language picks it for the site too, so the site and
  // its docs links stay in the language the visitor chose last.
  useEffect(() => {
    if (lang === "en" || lang === "th") rememberLanguage(lang);
  }, [lang]);
  useLayoutEffect(() => {
    markSection("docs");
    const container = document.querySelector<HTMLElement>(".docs-root");
    if (
      !direction ||
      !container ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const animation = container.animate(
      [
        { opacity: 0, transform: `translateX(${direction * 40}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    return () => animation.cancel();
  }, [direction]);

  return (
    <div className="docs-root" lang={lang}>
      <DocsLayout
        tree={tree}
        nav={{ title: "Rynnie / Docs", url: docsHome(lang) }}
        links={[
          {
            text: th ? "← กลับ" : "← Back",
            url: backHref,
            external: false,
            on: "nav",
          },
          {
            text: th ? "เว็บไซต์" : "Website",
            url: homeHref,
            external: false,
            on: "nav",
          },
          // An icon link: the Docs layout puts these at the bottom of the
          // sidebar.
          {
            type: "icon",
            icon: <BrandGithubIcon />,
            text: "GitHub",
            label: th ? "repository บน GitHub" : "GitHub repository",
            url: "https://github.com/tsundereyuki/web",
            external: true,
          },
        ]}
        // "Back to site" heads the sidebar, above the page tree; the mobile
        // menu drawer shows the same banner.
        sidebar={{ banner: <DocsBackButton lang={lang} /> }}
        // The site is dark only.
        themeSwitch={{ enabled: false }}
      >
        {children}
      </DocsLayout>
    </div>
  );
}
