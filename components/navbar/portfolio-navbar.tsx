"use client";

import { usePageReady } from "../layout/page-transition";
import BottomNavigation from "./bottom-navigation";
import styles from "./portfolio-navbar.module.css";

/**
 * The site's chrome inside the main frame: the navigation in the notch at
 * its bottom. (The social links live on /?tab=more&page=socials.)
 */
export default function PortfolioNavbar() {
  const pageReady = usePageReady();
  return (
    <header
      className={`portfolio-navbar-root ${styles.position}`}
      inert={!pageReady || undefined}
      aria-hidden={!pageReady || undefined}
    >
      <BottomNavigation />
    </header>
  );
}
