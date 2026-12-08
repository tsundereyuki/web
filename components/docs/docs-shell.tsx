"use client";

import {
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type * as PageTree from "fumadocs-core/page-tree";
import { DocsLayout, NavigationPanel } from "fumadocs-ui/layouts/flux";
import DocsBackButton from "./docs-back-button";
import {
  Sidebar,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "fumadocs-ui/layouts/flux/slots/sidebar";
import { resolveDocsReturn } from "@/app/lib/docs-return";
import {
  markSection,
  sectionEntryDirection,
} from "@/app/lib/section-transition";

const noopSubscribe = () => () => {};

// Flux (fumadocs-ui 16.19.4) renders its bottom navigation panel, which holds
// the sidebar toggle, outside its own sidebar provider, so the toggle throws
// "Missing SidebarContext". The provider is lifted above the whole layout
// instead, and the layout's own copy becomes a pass-through.
const PassThrough = ({ children }: { children?: ReactNode }) => <>{children}</>;
const sidebarSlots = {
  root: Sidebar,
  provider: PassThrough,
  trigger: SidebarTrigger,
  useSidebar,
};

export default function DocsShell({
  tree,
  children,
}: {
  tree: PageTree.Root;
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
  // own page transitions. Only the content container moves: Flux's bottom
  // panel is fixed, and a transform on its parent would drag it along. The
  // Web Animations API runs it on the compositor and leaves no transform behind.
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
    <SidebarProvider>
      <DocsLayout
        tree={tree}
        nav={{ title: "Rynnie / Docs", url: "/docs" }}
        themeSwitch={{ enabled: false }}
        links={[
          { text: "← Back", url: backHref, on: "nav" },
          { text: "Website", url: "/", on: "nav" },
          {
            text: "GitHub",
            url: "https://github.com/rnnve/web",
            external: true,
            on: "nav",
          },
        ]}
        containerProps={{ className: "docs-root" }}
        slots={{ sidebar: sidebarSlots }}
        // "Back to site" sits in the panel's empty left slot (Flux puts section
        // tabs there, which these docs don't use), beside search and the sidebar.
        renderNavigationPanel={(props) => (
          <NavigationPanel {...props} tabDropdown={<DocsBackButton />} />
        )}
      >
        {children}
      </DocsLayout>
    </SidebarProvider>
  );
}
