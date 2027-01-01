"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { isDocsPath } from "../../lib/i18n/i18n";

// Standalone routes never import the portfolio's animations or widgets.
const PortfolioShell = dynamic(() => import("./portfolio-shell"));
const SiteFrame = dynamic(() => import("../frame/site-frame"));

export default function RouteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const standalone =
    isDocsPath(pathname) ||
    pathname === "/_nf" ||
    pathname === "/nf" ||
    pathname === "/newtab" ||
    pathname === "/mdeditor" ||
    pathname === "/l2d" ||
    pathname === "/nt" ||
    pathname === "/redirect" ||
    pathname.startsWith("/redirect/") ||
    pathname === "/r" ||
    pathname.startsWith("/r/");

  // Once shown, the frame stays through a visit to the docs, so its video
  // carries on afterwards instead of loading again.
  const [framed, setFramed] = useState(!standalone);
  if (!standalone && !framed) setFramed(true);

  return (
    <>
      {framed && <SiteFrame parked={standalone} />}
      {standalone ? children : <PortfolioShell>{children}</PortfolioShell>}
    </>
  );
}
