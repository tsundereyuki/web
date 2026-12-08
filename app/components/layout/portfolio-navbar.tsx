"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  IconHomeFilled,
  IconCake,
  IconMailFilled,
  IconLanguage,
  IconLink,
  IconCode,
  IconBook,
} from "@tabler/icons-react";
import Link from "./intent-link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSiteSettings } from "../settings/site-settings-provider";
import { usePageReady } from "../../page-transition";
import LanguageSwitcher from "../settings/language-switcher";
import SocialLinks from "./social-links";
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
) {
  const x = useMotionValue(0);
  const width = useMotionValue(0);
  const opacity = useMotionValue(0);
  // The href the highlight last settled on. It springs only when this changes;
  // re-measurements (intro reveal, fonts, language) move it instantly.
  const placedHref = useRef<string | null>(null);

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
        (el === item ? (text?.offsetWidth ?? 0) : 0);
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
      const moving =
        placedHref.current !== null && placedHref.current !== activeHref;
      const transition = moving && !reducedMotion ? SPRING : INSTANT;
      if (transition === INSTANT) {
        x.jump(targetX);
        width.jump(targetWidth);
      } else {
        animate(x, targetX, transition);
        animate(width, targetWidth, transition);
      }
      placedHref.current = activeHref;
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
      if (!label || !text || label.offsetWidth >= text.offsetWidth) place();
    });
    observer.observe(nav);
    if (text) observer.observe(text);
    return () => observer.disconnect();
  }, [rail, activeHref, reducedMotion, x, width, opacity]);

  return { x, width, opacity };
}

export default function PortfolioNavbar() {
  const { t } = useSiteSettings();
  const reducedMotion = useReducedMotion() ?? false;
  const transition = reducedMotion ? INSTANT : SPRING;
  const rail = useRef<HTMLElement>(null);
  const [languageVisible, setLanguageVisible] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const languageButton = useRef<HTMLButtonElement>(null);
  const pageReady = usePageReady();
  const pathname = usePathname();
  // Rendering the next route can block the main thread for a moment. Switch the
  // active item on click so the pill and highlight animate before that work,
  // instead of jumping once the new page has committed.
  const [pending, setPending] = useState<{ href: string; from: string } | null>(
    null,
  );
  const activeHref =
    pending && pending.from === pathname ? pending.href : pathname;
  const highlight = useRailHighlight(rail, activeHref, reducedMotion);
  useEffect(() => {
    if (!languageVisible) return;
    const dismiss = (event: PointerEvent) => {
      if (!group.current?.contains(event.target as Node))
        setLanguageVisible(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLanguageVisible(false);
        languageButton.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [languageVisible]);
  const navItems = [
    { name: t("Home", "หน้าแรก"), href: "/", icon: IconHomeFilled },
    { name: t("Developing", "งานพัฒนา"), href: "/developing", icon: IconCode },
    { name: t("Birthday", "วันเกิด"), href: "/birthday", icon: IconCake },
    { name: t("Ask", "ถามเรา"), href: "/ask", icon: IconMailFilled },
  ];
  return (
    <TooltipProvider delayDuration={250}>
      <header
        className={`portfolio-navbar-root ${styles.position}`}
        inert={!pageReady || undefined}
        aria-hidden={!pageReady || undefined}
      >
        <div className={styles.navigationGroup} ref={group}>
          <nav
            ref={rail}
            className={styles.rail}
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
            {navItems.map(({ name, href, icon: Icon }) => (
              <Tooltip key={href}>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" asChild>
                    <Link
                      href={href}
                      prefetch
                      data-nav-href={href}
                      className={`${styles.item} ${styles.navItem}`}
                      aria-label={name}
                      aria-current={activeHref === href ? "page" : undefined}
                      onClick={(event) => {
                        setLanguageVisible(false);
                        if (
                          event.button === 0 &&
                          !event.metaKey &&
                          !event.ctrlKey &&
                          !event.shiftKey &&
                          !event.altKey
                        )
                          setPending({ href, from: pathname });
                      }}
                    >
                      <span className={styles.icon}>
                        <Icon size={16} stroke={1.8} aria-hidden="true" />
                      </span>
                      {/* The label animates its real width, so the pill and rail resize through normal layout. */}
                      <AnimatePresence initial={false}>
                        {activeHref === href && (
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
                  side="bottom"
                  sideOffset={9}
                  collisionPadding={8}
                  className={styles.tooltipContent}
                >
                  {name}
                </TooltipContent>
              </Tooltip>
            ))}
            <span
              className={styles.separator}
              role="separator"
              aria-orientation="vertical"
            />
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
                  >
                    <IconLink size={16} stroke={1.8} aria-hidden="true" />
                  </a>
                </Button>
              </TooltipTrigger>
              <TooltipContent
                side="bottom"
                sideOffset={9}
                collisionPadding={8}
                className={styles.tooltipContent}
              >
                {t("Socials", "โซเชียล")}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  ref={languageButton}
                  variant="ghost"
                  size="icon"
                  className={`${styles.item} ${styles.navItem}`}
                  aria-label={
                    languageVisible
                      ? t("Hide language switcher", "ซ่อนตัวเลือกภาษา")
                      : t("Show language switcher", "แสดงตัวเลือกภาษา")
                  }
                  aria-expanded={languageVisible}
                  aria-controls="site-language-controls"
                  onClick={() => setLanguageVisible((value) => !value)}
                >
                  <IconLanguage size={16} stroke={1.8} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent
                side="bottom"
                sideOffset={9}
                collisionPadding={8}
                className={styles.tooltipContent}
              >
                {t("Language", "ภาษา")}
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
                      setLanguageVisible(false);
                    }}
                  >
                    <span className={styles.icon}>
                      <IconBook size={16} stroke={1.8} aria-hidden="true" />
                    </span>
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent
                side="bottom"
                sideOffset={9}
                collisionPadding={8}
                className={styles.tooltipContent}
              >
                {t("Docs", "เอกสาร")}
              </TooltipContent>
            </Tooltip>
          </nav>
          <div
            id="site-language-controls"
            hidden={!languageVisible}
            className={styles.languagePanel}
          >
            <LanguageSwitcher />
          </div>
        </div>
        <div className={styles.utilities}>
          <SocialLinks />
        </div>
      </header>
    </TooltipProvider>
  );
}
