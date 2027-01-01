"use client";

import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { Dialog } from "radix-ui";
import { XIcon } from "@curet/icons";
import { useOptionalSiteSettings } from "@/components/settings/site-settings-provider";
import { originAt } from "@/lib/transitions/dialog-origin";
import { TagDialogContent, tagDialogWarmers } from "./tag-dialog-lazy";
import { useTagPopover } from "./tag-popover";
import styles from "./flag-dialog.module.css";
import { borderStyle } from "./dialog-border";

export type Text = { en: string; th: string };

/**
 * A markdown tag that names a term (<Flag>, <lgbtq>, <dere>): its picture (and
 * text, when given) as a button that opens a short explanation of the term,
 * crediting where it was summarized from at the bottom.
 */
export default function TermDialog({
  link,
  graphic,
  name,
  aka,
  summary,
  note,
  credit,
  colors,
  children,
}: {
  /** The data attribute the button is styled and found by. */
  link: { "data-flag-link": string } | { "data-dere-link": string };
  graphic: ReactNode;
  name: Text;
  /** A small line under the heading: other names, or where the word is from. */
  aka: Text | null;
  summary: Text;
  note: Text;
  credit: { href: string; label: Text };
  /** The dialog's animated border. */
  colors: readonly string[];
  children?: ReactNode;
}) {
  const settings = useOptionalSiteSettings();
  const t = (text: Text) => (settings?.language === "th" ? text.th : text.en);
  const popover = useTagPopover();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // Measured when it opens (and again when it closes, in case the page scrolled).
  const [origin, setOrigin] = useState("50% 50%");
  const toggle = (next: boolean) => {
    setOrigin(originAt(trigger.current));
    setOpen(next);
  };
  const label = t({ en: `What ${name.en} means`, th: `${name.th} คืออะไร` });
  return (
    <Dialog.Root open={open} onOpenChange={toggle} modal={!popover}>
      <Dialog.Trigger
        {...tagDialogWarmers}
        ref={trigger}
        className={styles.trigger}
        {...link}
        data-term-text={children ? "" : undefined}
        // With text, the text names the button; a bare picture needs a name.
        aria-label={children ? undefined : label}
        title={label}
      >
        {graphic}
        {children && <> {children}</>}
      </Dialog.Trigger>
      <AnimatePresence>
        {open && (
          <TagDialogContent
            popover={popover}
            trigger={trigger}
            origin={origin}
            className={styles.content}
            overlayClassName={styles.overlay}
            style={borderStyle(colors)}
          >
            <div className={styles.heading}>
              {graphic}
              <div>
                <Dialog.Title className={styles.title}>{t(name)}</Dialog.Title>
                {aka && <p className={styles.aka}>{t(aka)}</p>}
              </div>
            </div>
            <Dialog.Description className={styles.summary}>
              {t(summary)}
            </Dialog.Description>
            <p className={styles.note}>{t(note)}</p>
            <p className={styles.credit}>
              {t({ en: "Summarized from ", th: "สรุปจาก" })}
              <a href={credit.href} target="_blank" rel="noreferrer">
                {t(credit.label)}
              </a>
              {t({ en: ".", th: "" })}
            </p>
            <Dialog.Close
              className={styles.close}
              aria-label={t({ en: "Close", th: "ปิด" })}
            >
              <XIcon size={16} aria-hidden />
            </Dialog.Close>
          </TagDialogContent>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
