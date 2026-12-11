"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type MouseEvent,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type Transition,
} from "motion/react";
import {
  IconHomeFilled,
  IconCake,
  IconMailFilled,
  IconLink,
  IconCode,
  IconBook,
  IconChevronRight,
} from "@tabler/icons-react";
import Link from "./intent-link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSiteSettings } from "../settings/site-settings-provider";
import LanguageSwitcher from "../settings/language-switcher";
import ThemeSwitcher, { useTheme } from "../settings/theme-switcher";
import { rememberDocsReturn } from "../../lib/docs-return";
import styles from "./portfolio-navbar.module.css";

// The label, the pills it widens, and the highlight all share this spring.
const SPRING = { type: "spring", visualDuration: 0.32, bounce: 0.18 } as const;
const INSTANT = { duration: 0 } as const;
// Motion runs opacity on the browser's animation clock, but width and the
// highlight run on its frame loop. An onUpdate handler keeps the label fade on
// the frame loop so the two cannot drift apart when the main thread is busy.
const keepOnFrameLoop = () => {};

/**
 * One highlight for the whole rail. Its position and width follow the active
 * pill's final size with the same spring the label uses, so it slides between
 * items and stretches with the label instead of being projected with transforms.
 */
function useRailHighlight(
  rail: React.RefObject<HTMLElement | null>,
  activeHref: string,
  reducedMotion: boolean,
  // Whether the current page's name is shown; on phones it folds away while
  // the menu is open, and the highlight shrinks to the icon with it.
  showLabel: boolean,
) {
  const x = useMotionValue(0);
  const width = useMotionValue(0);
  const opacity = useMotionValue(0);
  // The href the highlight last settled on. It springs only when this changes;
  // re-measurements (intro reveal, fonts, language) move it instantly.
  const placedHref = useRef<string | null>(null);
  const placedLabel = useRef(showLabel);
  const placedTarget = useRef({ x: 0, width: 0 });

  useEffect(() => {
    const nav = rail.current;
    if (!nav) return;
    const items = [...nav.querySelectorAll<HTMLElement>("[data-nav-href]")];
    const index = items.findIndex(
      (item) => item.getAttribute("data-nav-href") === activeHref,
    );
    const item = items[index];
    // Until the highlight is placed, CSS marks the current page in place.
    const setReady = (ready: boolean) => {
      opacity.jump(ready ? 1 : 0);
      if (ready) nav.setAttribute("data-highlight-ready", "");
      else nav.removeAttribute("data-highlight-ready");
    };
    if (!item) {
      setReady(false);
      placedHref.current = null;
      return;
    }
    const text = item.querySelector<HTMLElement>("[data-label-text]");
    const place = () => {
      // Target the settled layout: other pills closed to their icon and this
      // pill fully open. Reading live sizes mid-animation would lag behind.
      const settled = (el: HTMLElement) =>
        el.offsetWidth -
        (el.querySelector<HTMLElement>("[data-nav-label]")?.offsetWidth ?? 0) +
        (el === item && showLabel ? (text?.offsetWidth ?? 0) : 0);
      const first = items[0];
      const gap = items[1]
        ? items[1].offsetLeft - first.offsetLeft - first.offsetWidth
        : 0;
      let targetX = first.offsetLeft;
      for (const el of items.slice(0, index)) targetX += settled(el) + gap;
      const targetWidth = settled(item);
      // Skip while the rail is hidden or not laid out yet.
      if (!nav.offsetWidth) return;
      if (
        !Number.isFinite(targetX) ||
        !Number.isFinite(targetWidth) ||
        !targetWidth
      )
        return;
      // Resizes while the pill animates land on the same target: leave the
      // running spring alone rather than jump it to the end.
      if (
        placedHref.current === activeHref &&
        placedLabel.current === showLabel &&
        Math.abs(placedTarget.current.x - targetX) < 0.5 &&
        Math.abs(placedTarget.current.width - targetWidth) < 0.5
      ) {
        setReady(true);
        return;
      }
      const moving =
        placedHref.current !== null &&
        (placedHref.current !== activeHref ||
          placedLabel.current !== showLabel);
      const transition = moving && !reducedMotion ? SPRING : INSTANT;
      if (transition === INSTANT) {
        x.jump(targetX);
        width.jump(targetWidth);
      } else {
        animate(x, targetX, transition);
        animate(width, targetWidth, transition);
      }
      placedHref.current = activeHref;
      placedLabel.current = showLabel;
      placedTarget.current = { x: targetX, width: targetWidth };
      setReady(true);
    };
    place();
    if (typeof ResizeObserver === "undefined") return;
    // The rail is hidden during the page intro, and language changes or late
    // font loads change the label's width: measure again when either resizes.
    // Only measure once the label has finished opening, so the spring keeps
    // its target while the pill grows.
    const observer = new ResizeObserver(() => {
      const label = item.querySelector<HTMLElement>("[data-nav-label]");
      if (
        !showLabel ||
        !label ||
        !text ||
        label.offsetWidth >= text.offsetWidth
      )
        place();
    });
    observer.observe(nav);
    if (text) observer.observe(text);
    return () => observer.disconnect();
  }, [rail, activeHref, reducedMotion, showLabel, x, width, opacity]);

  return { x, width, opacity };
}

const NARROW_QUERY = "(max-width: 767px)";

function useNarrowScreen() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia?.(NARROW_QUERY);
      query?.addEventListener("change", onChange);
      return () => query?.removeEventListener("change", onChange);
    },
    () => window.matchMedia?.(NARROW_QUERY).matches ?? false,
    () => false,
  );
}

/**
 * One route in the bottom bar: an icon, plus the page's name while it's the
 * current page. The name opens its real width, so the pill (and the notch
 * around the bar) resize through normal layout.
 */
export function NavigationItem({
  name,
  href,
  icon: Icon,
  active,
  showLabel = true,
  transition,
  onNavigate,
}: {
  name: string;
  href: string;
  icon: ComponentType<{
    size?: number;
    stroke?: number;
    "aria-hidden"?: boolean | "true";
  }>;
  active: boolean;
  /** Whether the active item spells out its name; off when space is short. */
  showLabel?: boolean;
  transition: Transition;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" asChild>
          <Link
            href={href}
            prefetch
            data-nav-href={href}
            className={`${styles.item} ${styles.navItem}`}
            aria-label={name}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
          >
            <span className={styles.icon}>
              <Icon size={16} stroke={1.8} aria-hidden="true" />
            </span>
            <AnimatePresence initial={false}>
              {active && showLabel && (
                <motion.span
                  key="label"
                  className={styles.label}
                  data-nav-label
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: "auto", opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={transition}
                  onUpdate={keepOnFrameLoop}
                >
                  <span className={styles.labelText} data-label-text>
                    {name}
                  </span>
                </motion.span>
              )}
            </AnimatePresence>
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent
        side="top"
        sideOffset={9}
        collisionPadding={8}
        className={styles.tooltipContent}
      >
        {name}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * The site's navigation, sitting in a notch cut into the bottom edge of the
 * main frame (see .navigationGroup in portfolio-navbar.module.css). The notch
 * is this bar's own box, so it follows the bar's width as labels and the
 * "more" items open and close.
 */
export default function BottomNavigation() {
  const { t } = useSiteSettings();
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion() ?? false;
  const transition = reducedMotion ? INSTANT : SPRING;
  const rail = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  // On phones the menu opens beside the routes, so the current page's name
  // folds away to make room for it.
  const narrow = useNarrowScreen();
  const group = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  // Rendering the next route can block the main thread for a moment. Switch the
  // active item on click so the pill and highlight animate before that work,
  // instead of jumping once the new page has committed.
  const [pending, setPending] = useState<{ href: string; from: string } | null>(
    null,
  );
  const activeHref =
    pending && pending.from === pathname ? pending.href : pathname;
  const highlight = useRailHighlight(
    rail,
    activeHref,
    reducedMotion,
    !(menuOpen && narrow),
  );
  useEffect(() => {
    if (!menuOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!group.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);
  const navItems = [
    { name: t("Home", "หน้าแรก"), href: "/", icon: IconHomeFilled },
    { name: t("Developing", "งานพัฒนา"), href: "/developing", icon: IconCode },
    { name: t("Birthday", "วันเกิด"), href: "/birthday", icon: IconCake },
    { name: t("Ask", "ถามเรา"), href: "/ask", icon: IconMailFilled },
  ];
  return (
    <div className={styles.navigationGroup} ref={group}>
      <nav
        ref={rail}
        className={`${styles.rail} vt-text-center`}
        style={{ viewTransitionName: "site-nav" }}
        aria-label={t("Primary navigation", "เมนูหลัก")}
      >
        <motion.span
          className={styles.activeHighlight}
          style={{
            x: highlight.x,
            width: highlight.width,
            opacity: highlight.opacity,
          }}
          data-active-highlight
          aria-hidden="true"
        />
        {navItems.map(({ name, href, icon }) => (
          <NavigationItem
            key={href}
            name={name}
            href={href}
            icon={icon}
            active={activeHref === href}
            showLabel={!(menuOpen && narrow)}
            transition={transition}
            onNavigate={(event) => {
              setMenuOpen(false);
              if (
                event.button === 0 &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey
              )
                setPending({ href, from: pathname });
            }}
          />
        ))}
        <span
          className={styles.separator}
          role="separator"
          aria-orientation="vertical"
        />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              ref={menuButton}
              variant="ghost"
              size="icon"
              className={`${styles.item} ${styles.navItem}`}
              aria-label={
                menuOpen
                  ? t("Show less", "แสดงน้อยลง")
                  : t("Show more", "แสดงเพิ่มเติม")
              }
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <motion.span
                className={styles.icon}
                animate={{ rotate: menuOpen ? 180 : 0 }}
                transition={transition}
              >
                <IconChevronRight size={16} stroke={1.8} aria-hidden="true" />
              </motion.span>
            </Button>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            sideOffset={9}
            collisionPadding={8}
            className={styles.tooltipContent}
          >
            {menuOpen
              ? t("Show less", "แสดงน้อยลง")
              : t("Show more", "แสดงเพิ่มเติม")}
          </TooltipContent>
        </Tooltip>
        {/* Socials, docs, and language slide out of the rail's right side, opening their real width like the page labels. */}
        <AnimatePresence initial={false}>
          {menuOpen && (
            <motion.div
              key="more"
              id="site-menu"
              role="group"
              aria-label={t("More", "เพิ่มเติม")}
              className={styles.more}
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "auto", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={transition}
              onUpdate={keepOnFrameLoop}
            >
              <div className={styles.moreItems}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`${styles.item} ${styles.navItem}`}
                      asChild
                    >
                      <a
                        href="https://haunt.gg/rnn"
                        target="_blank"
                        rel="noreferrer"
                        aria-label={t(
                          "Socials (opens in a new tab)",
                          "โซเชียล (เปิดในแท็บใหม่)",
                        )}
                        onClick={() => setMenuOpen(false)}
                      >
                        <span className={styles.icon}>
                          <IconLink size={16} stroke={1.8} aria-hidden="true" />
                        </span>
                      </a>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    sideOffset={9}
                    collisionPadding={8}
                    className={styles.tooltipContent}
                  >
                    {t("Socials", "โซเชียล")}
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" asChild>
                      <Link
                        href="/docs"
                        className={`${styles.item} ${styles.navItem}`}
                        aria-label={t("Docs", "เอกสาร")}
                        onClick={() => {
                          rememberDocsReturn(
                            `${pathname}${window.location.search}`,
                          );
                          setMenuOpen(false);
                        }}
                      >
                        <span className={styles.icon}>
                          <IconBook size={16} stroke={1.8} aria-hidden="true" />
                        </span>
                      </Link>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    sideOffset={9}
                    collisionPadding={8}
                    className={styles.tooltipContent}
                  >
                    {t("Docs", "เอกสาร")}
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <LanguageSwitcher
                      className={`${styles.item} ${styles.navItem}`}
                    />
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    sideOffset={9}
                    collisionPadding={8}
                    className={styles.tooltipContent}
                  >
                    {t("ภาษาไทย", "English")}
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <ThemeSwitcher
                      className={`${styles.item} ${styles.navItem}`}
                    />
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    sideOffset={9}
                    collisionPadding={8}
                    className={styles.tooltipContent}
                  >
                    {theme === "dark"
                      ? t("Light theme", "ธีมสว่าง")
                      : t("Dark theme", "ธีมมืด")}
                  </TooltipContent>
                </Tooltip>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </div>
  );
}
