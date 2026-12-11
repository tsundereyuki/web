"use client";

import {
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type * as PageTree from "fumadocs-core/page-tree";
import { DocsLayout } from "fumadocs-ui/layouts/glass";
import {
  Sidebar,
  SidebarDrawer,
  SidebarProvider,
  useSidebar,
  type SidebarProps,
} from "fumadocs-ui/layouts/glass/slots/sidebar";
import DocsBackButton from "./docs-back-button";
import ThemeSwitcher from "@/app/components/settings/theme-switcher";
import { resolveDocsReturn } from "@/app/lib/docs-return";
import { docsHome } from "@/app/lib/i18n";
import {
  markSection,
  sectionEntryDirection,
} from "@/app/lib/section-transition";

const noopSubscribe = () => () => {};

// Glass renders a sidebar's children below the page tree, so "Back to site"
// sits at the bottom of the floating sidebar.
function SidebarWithBack({ children, ...props }: SidebarProps) {
  return (
    <Sidebar {...props}>
      {children}
      <div className="docs-sidebar-footer">
        <DocsBackButton />
      </div>
    </Sidebar>
  );
}
const sidebarSlots = {
  main: SidebarWithBack,
  drawer: SidebarDrawer,
  provider: SidebarProvider,
  use: useSidebar,
};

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
    () => resolveDocsReturn(document.referrer, window.location.origin, "/"),
    () => "/",
  );

  // Coming from the site, slide the docs in from the right, matching the site's
  // own page transitions. The Web Animations API runs it on the compositor and leaves no transform behind.
  const [direction] = useState(() => sectionEntryDirection("docs"));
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
          { text: "← Back", url: backHref, on: "nav" },
          { text: "Website", url: "/", on: "nav" },
          {
            text: "GitHub",
            url: "https://github.com/tsundereyuki/web",
            external: true,
            on: "nav",
          },
        ]}
        slots={{
          sidebar: sidebarSlots,
          // The site's own switcher, so the docs and the portfolio share one theme.
          themeSwitch: ({ className }: { className?: string }) => (
            <ThemeSwitcher
              language={lang}
              className={`text-fd-muted-foreground hover:text-fd-accent-foreground ${className ?? ""}`}
            />
          ),
        }}
      >
        {children}
      </DocsLayout>
      <DocsBackButton floating />
    </div>
  );
}
