"use client";

import { TooltipProvider } from "@/components/ui/tooltip";
import { usePageReady } from "../../page-transition";
import BottomNavigation from "./bottom-navigation";
import SocialLinks from "./social-links";
import styles from "./portfolio-navbar.module.css";

/**
 * The site's chrome inside the main frame: social icons in its top right
 * corner, and the navigation in the notch at the bottom.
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
        <div className={styles.utilities}>
          <SocialLinks />
        </div>
      </header>
    </TooltipProvider>
  );
}
