"use client";

import type { ReactNode } from "react";
import PageTransition from "../../page-transition";
import MainFrame from "./main-frame";
import PortfolioNavbar from "./portfolio-navbar";
import PortfolioPreloads from "./portfolio-preloads";
import SiteSettingsProvider from "../settings/site-settings-provider";
import ExternalLinkConfirmation from "../feedback/external-link-confirmation";
import styles from "./portfolio-navbar.module.css";
export default function PortfolioShell({ children }: { children: ReactNode }) {
  return (
    <SiteSettingsProvider>
      <ExternalLinkConfirmation />
      <PortfolioPreloads />
      <MainFrame />
      <div className={styles.content}>
        <PageTransition persistent={<PortfolioNavbar />}>
          {children}
        </PageTransition>
      </div>
    </SiteSettingsProvider>
  );
}
