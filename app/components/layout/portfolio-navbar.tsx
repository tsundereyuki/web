"use client";

import { TooltipProvider } from "@/components/ui/tooltip";
import { usePageReady } from "../../page-transition";
import BottomNavigation from "./bottom-navigation";
import styles from "./portfolio-navbar.module.css";

/**
 * The site's chrome inside the main frame: the navigation in the notch at
 * its bottom. (The social links live on /?tab=more&page=socials.)
 */
export default function PortfolioNavbar() {
  const pageReady = usePageReady();
  return (
    <TooltipProvider delayDuration={250}>
      <header
        className={`portfolio-navbar-root ${styles.position}`}
        inert={!pageReady || undefined}
        aria-hidden={!pageReady || undefined}
      >
        <BottomNavigation />
      </header>
    </TooltipProvider>
  );
}
