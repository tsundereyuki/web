"use client";

import type { ReactNode } from "react";
import PageTransition from "./page-transition";
import MainFrame from "./main-frame";
import PortfolioNavbar from "./portfolio-navbar";
import PortfolioPreloads from "./portfolio-preloads";
import CornerStatus from "../status/corner-status";
import SiteSettingsProvider from "../settings/site-settings-provider";
import styles from "./portfolio-navbar.module.css";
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
