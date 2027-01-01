"use client";

import {
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  BookBookmarkIcon,
  HomeIcon,
  GridIcon,
  CodeIcon,
  ChevronRightIcon,
  NotebookIcon,
} from "@curet/icons";
import TabLens from "@/components/kavyn/tab-lens";
import Link from "./intent-link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSiteSettings } from "../settings/site-settings-provider";
import { findMorePage, MORE_HREF } from "../../lib/more-pages";
import { frameBays } from "../../lib/frame-outline";
import { findTab, tabHref } from "../../lib/tabs";
import { SettingsButton, SettingsPanel } from "./settings-button";
import styles from "./portfolio-navbar.module.css";

// The menu and the breadcrumb open with the lens's spring.
const SPRING = { type: "spring", stiffness: 420, damping: 32 } as const;
const INSTANT = { duration: 0 } as const;
// Motion runs opacity on the browser's animation clock and width on its frame
// loop; an onUpdate handler keeps both on the frame loop so they stay in step.
const keepOnFrameLoop = () => {};

const ICON = { size: 14, strokeWidth: 1.8, "aria-hidden": true } as const;

/**
 * The site's navigation, sitting in a notch cut into the bottom edge of the
 * main frame (see .navigationGroup in portfolio-navbar.module.css). The notch
 * is this bar's own box, so it follows the bar's width as labels open and
 * close. It starts with the settings button (a random profile picture,
 * settings-button.tsx), as on cosmin.gg.
 */
export default function BottomNavigation() {
  // Search params make a statically rendered page fall back to client
  // rendering up to the nearest Suspense; the fallback keeps the bar in their
  // HTML. Dynamic pages (/ and its tabs) render the real one on the server.
  return (
    <Suspense fallback={<Navigation tab={null} page={null} />}>
      <NavigationWithParams />
    </Suspense>
  );
}

function NavigationWithParams() {
  const params = useSearchParams();
  return (
    <Navigation
      tab={params?.get("tab") ?? null}
      page={params?.get("page") ?? null}
    />
  );
}

function Navigation({
  tab,
  page,
}: {
  tab: string | null;
  page: string | null;
}) {
  const { t } = useSiteSettings();
  const reducedMotion = useReducedMotion() ?? false;
  const transition = reducedMotion ? INSTANT : SPRING;
  const [settle, setSettle] = useState(false);
  // Folds the names away after a click, until the pointer leaves the bar.
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => frameBays.add("bottom", group.current!), []);
  // The settings open inside the notch, above the navigation, which grows up
  // to hold them. Escape or a click outside the notch closes them.
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Still sliding down after closing: the notch keeps fitting them till then.
  const [settingsLeaving, setSettingsLeaving] = useState(false);
  if (settingsOpen && settingsLeaving) setSettingsLeaving(false);
  const settingsId = useId();
  useEffect(() => {
    if (!settingsOpen) return;
    const outside = (event: PointerEvent) => {
      if (group.current?.contains(event.target as Node)) return;
      setSettingsLeaving(true);
      setSettingsOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSettingsLeaving(true);
      setSettingsOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", onKey);
    };
  }, [settingsOpen]);
  const pathname = usePathname();
  // Top-level pages are tabs of /, so the current item is named by ?tab.
  // Blog posts (/blog/<slug>) light up the Blog item.
  const currentHref =
    pathname === "/"
      ? tabHref(findTab(tab))
      : pathname.startsWith("/blog/")
        ? "/blog"
        : pathname;
  // Rendering the next route can block the main thread for a moment. Switch the
  // active item on click so the pill and highlight animate before that work,
  // instead of jumping once the new page has committed.
  const [pending, setPending] = useState<{ href: string; from: string } | null>(
    null,
  );
  // Forget the click once the page has changed, or a later visit back to
  // `from` (say, through a link in the page) would show the old target.
  if (pending && pending.from !== currentHref) setPending(null);
  const activeHref =
    pending && pending.from === currentHref ? pending.href : currentHref;
  // Views inside More (&page=…) name themselves after the More item.
  const morePage =
    currentHref === MORE_HREF && activeHref === MORE_HREF
      ? findMorePage(page)
      : undefined;
  const crumb = morePage && t(morePage.name.en, morePage.name.th);
  // Only the current page shows its name; the others are just icons until the
  // pointer is over the bar (see .labelWrap).
  const collapse = (active: boolean) => !active;
  const navItems = [
    {
      name: t("Home", "หน้าแรก"),
      href: "/",
      icon: <HomeIcon variant="solid" {...ICON} />,
    },
    // Profile is hidden for now; /?tab=profile still works. To bring it back:
    // (import UserIcon) { name: t("Profile", "โปรไฟล์"), href: tabHref("profile"), icon: <UserIcon {...ICON} /> },
    {
      name: t("Developing", "งานพัฒนา"),
      href: tabHref("dev"),
      icon: <CodeIcon {...ICON} />,
    },
    {
      name: t("Blog", "บล็อก"),
      href: "/blog",
      icon: <NotebookIcon {...ICON} />,
    },
    {
      name: t("Collections", "คอลเลกชัน"),
      href: "/collections",
      icon: <BookBookmarkIcon {...ICON} />,
    },
    {
      name: t("More", "เพิ่มเติม"),
      href: MORE_HREF,
      icon: <GridIcon variant="solid" {...ICON} />,
    },
  ];
  const activeIndex = navItems.findIndex((item) => item.href === activeHref);
  const reach = Math.max(
    Math.max(activeIndex, 0),
    navItems.length - 1 - Math.max(activeIndex, 0),
  );
  return (
    <div
      className={styles.navigationGroup}
      ref={group}
      // The settle bounce plays when the pointer leaves, not on first paint.
      data-settle={settle || undefined}
      // Snow builds up on it in winter mode (effects/snow-canvas.tsx).
      data-snow-ledge
      data-settings={settingsOpen || settingsLeaving || undefined}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setSettle(true);
      }}
    >
      <AnimatePresence
        initial={false}
        onExitComplete={() => setSettingsLeaving(false)}
      >
        {settingsOpen && (
          <motion.div
            key="settings"
            className={styles.settingsSlot}
            // Slides up into the growing notch, and back down on closing.
            initial={{ height: 0, opacity: 0, y: 14 }}
            animate={{ height: "auto", opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: 14 }}
            transition={transition}
            onUpdate={keepOnFrameLoop}
          >
            <SettingsPanel id={settingsId} />
          </motion.div>
        )}
      </AnimatePresence>
      <div className={styles.navRow}>
        <SettingsButton
          open={settingsOpen}
          panelId={settingsId}
          onToggle={() => {
            if (settingsOpen) setSettingsLeaving(true);
            setSettingsOpen(!settingsOpen);
          }}
        />
        <span
          className={styles.separator}
          role="separator"
          aria-orientation="vertical"
        />
        <TabLens
          className={`${styles.rail} vt-text-center`}
          itemClassName={styles.lensItem}
          lensClassName={styles.lens}
          cssLabels
          labelWrapClassName={styles.labelWrap}
          labelClassName={styles.label}
          style={{ viewTransitionName: "site-nav" }}
          aria-label={t("Primary navigation", "เมนูหลัก")}
          linkAs={Link}
          index={activeIndex === -1 ? navItems.length : activeIndex}
          onChange={(i, event) => {
            const { href } = navItems[i];
            if (
              event.button === 0 &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey
            ) {
              setPending({ href, from: currentHref });
            }
          }}
          items={navItems.map(({ name, href, icon }, i) => {
            const active = href === activeHref;
            const itemCrumb = href === MORE_HREF && active ? crumb : undefined;
            // Names unfold outward from the current page and fold back inward.
            const offset = Math.abs(i - Math.max(activeIndex, 0));
            return {
              href,
              icon,
              style: { "--offset": offset, "--reach": reach } as CSSProperties,
              name: itemCrumb ? `${name} › ${itemCrumb}` : name,
              collapsed: collapse(active),
              label: (
                <>
                  {name}
                  {/* "More" alone doesn't say where the link goes. */}
                  {href === MORE_HREF && (
                    <span className="sr-only"> {t("pages", "หน้า")}</span>
                  )}
                  <AnimatePresence initial={false}>
                    {itemCrumb && (
                      <motion.span
                        key={itemCrumb}
                        className={styles.crumb}
                        data-nav-crumb
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: "auto", opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        transition={transition}
                        onUpdate={keepOnFrameLoop}
                      >
                        <span className={styles.crumbText}>
                          <ChevronRightIcon
                            size={11}
                            strokeWidth={2}
                            aria-hidden="true"
                            className={styles.crumbSeparator}
                          />
                          {itemCrumb}
                        </span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </>
              ),
            };
          })}
        ></TabLens>
      </div>
    </div>
  );
}
