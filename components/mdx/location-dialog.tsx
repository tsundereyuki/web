"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { Dialog } from "radix-ui";
import { XIcon } from "@curet/icons";
import { useOptionalSiteSettings } from "@/app/components/settings/site-settings-provider";
import { originAt } from "@/app/lib/dialog-origin";
import type { Place } from "./places";
import flagStyles from "./flag-dialog.module.css";
import { TagDialogContent, tagDialogWarmers } from "./tag-dialog-lazy";
import { useTagPopover } from "./tag-popover";
import styles from "./location-dialog.module.css";
import { borderStyle, colorsAround } from "./dialog-border";
import borderStyles from "./dialog-border.module.css";

/**
 * The place as a link to Google Maps that, on a plain click, opens a dialog
 * instead: the place's name, a short summary (from places.ts, when there is
 * one) and a button to open it in Google Maps. It grows out of the
 * word like the flag dialogs. Middle-click, a modifier key or no JavaScript
 * still follow the link.
 */
export default function LocationDialog({
  place,
  href,
  info,
  flag,
  colors = [],
  children,
}: {
  /** "Province, Country", as searched on Google Maps. */
  place: string;
  href: string;
  info: Place | null;
  flag: ReactNode;
  /** The country's flag colors, for the border when no <color> is around it. */
  colors?: readonly string[];
  children: ReactNode;
}) {
  const settings = useOptionalSiteSettings();
  const language = settings?.language ?? "en";
  const th = language === "th";
  const popover = useTagPopover();
  const trigger = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const [border, setBorder] = useState<string[]>([]);
  const toggle = (next: boolean) => {
    setOrigin(originAt(trigger.current));
    if (next) setBorder(colorsAround(trigger.current, colors));
    setOpen(next);
  };
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    toggle(true);
  };
  const name = info ? (th ? info.name.th : info.name.en) : place;

  return (
    <Dialog.Root open={open} onOpenChange={toggle} modal={!popover}>
      <a
        {...tagDialogWarmers}
        ref={trigger}
        href={href}
        target="_blank"
        rel="noreferrer"
        title={th ? `${place} บน Google Maps` : `${place} on Google Maps`}
        data-location={place}
        aria-haspopup="dialog"
        onClick={onClick}
        // Inherit the color (and a <color> gradient's transparent fill) instead
        // of the page's link color, so <color> around it still shows.
        // No underline: the bio and docs underline links, but a place reads as text.
        style={{ color: "inherit", textDecoration: "none" }}
      >
        {flag}
        {children}
      </a>
      <AnimatePresence>
        {open && (
          <TagDialogContent
            popover={popover}
            trigger={trigger}
            origin={origin}
            className={`${flagStyles.content} ${styles.content} ${borderStyles.animatedBorder}`}
            overlayClassName={flagStyles.overlay}
            style={borderStyle(border)}
            width={360}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              trigger.current?.focus();
            }}
          >
            <div className={flagStyles.heading}>
              {flag}
              <div>
                <Dialog.Title className={`${flagStyles.title} normal-case`}>
                  {name.trim()}
                </Dialog.Title>
                {info && (
                  <p className={flagStyles.aka}>
                    {th ? info.kind.th : info.kind.en}
                  </p>
                )}
              </div>
            </div>
            {info ? (
              <Dialog.Description className={flagStyles.summary}>
                {th ? info.summary.th : info.summary.en}
              </Dialog.Description>
            ) : (
              <Dialog.Description className="sr-only">
                {th ? `${place} บน Google Maps` : `${place} on Google Maps`}
              </Dialog.Description>
            )}
            <a
              className={styles.open}
              href={href}
              target="_blank"
              rel="noreferrer"
            >
              {th ? "เปิดใน Google Maps" : "Open in Google Maps"}
              <span aria-hidden="true">↗</span>
            </a>
            <Dialog.Close
              className={flagStyles.close}
              aria-label={th ? "ปิด" : "Close"}
            >
              <XIcon size={16} aria-hidden />
            </Dialog.Close>
          </TagDialogContent>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
