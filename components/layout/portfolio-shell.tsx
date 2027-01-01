"use client";

import type { ReactNode } from "react";
import PageTransition from "./page-transition";
import MainFrame from "../frame/main-frame";
import PortfolioNavbar from "../navbar/portfolio-navbar";
import PortfolioPreloads from "./portfolio-preloads";
import CornerStatus from "../status/corner-status";
import SiteSettingsProvider from "../settings/site-settings-provider";
import styles from "../navbar/portfolio-navbar.module.css";
export default function PortfolioShell({ children }: { children: ReactNode }) {
  return (
    <SiteSettingsProvider>
      <PortfolioPreloads />
      <MainFrame />
      <div className={styles.content}>
        <PageTransition
          persistent={
            <>
              <PortfolioNavbar />
              <CornerStatus />
            </>
          }
        >
          {children}
        </PageTransition>
      </div>
    </SiteSettingsProvider>
  );
}
