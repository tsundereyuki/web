"use client";

import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { Dialog } from "radix-ui";
import { XIcon } from "@curet/icons";
import { useOptionalSiteSettings } from "@/app/components/settings/site-settings-provider";
import { originAt } from "@/app/lib/dialog-origin";
import { NAME_LISTS, type NameList } from "@/content/names";
import { TagDialogContent, tagDialogWarmers } from "./tag-dialog-lazy";
import { useTagPopover } from "./tag-popover";
import styles from "./flag-dialog.module.css";
import namesStyles from "./names.module.css";
import { borderStyle } from "./dialog-border";
import borderStyles from "./dialog-border.module.css";

type Text = { en: string; th: string };

/**
 * `<names />`: a button that opens a dialog listing other names, from
 * content/names/index.ts. `<names list="friends" />` picks another list;
 * with text, the text is the button: `<names>yuki</names>`.
 */
export default function Names({
  list = "default",
  children,
}: {
  list?: string;
  children?: ReactNode;
}) {
  const settings = useOptionalSiteSettings();
  const t = (text: Text) => (settings?.language === "th" ? text.th : text.en);
  const popover = useTagPopover();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const data: NameList | undefined = Object.hasOwn(NAME_LISTS, list)
    ? NAME_LISTS[list as keyof typeof NAME_LISTS]
    : undefined;
  if (!data) return null;
  const toggle = (next: boolean) => {
    setOrigin(originAt(trigger.current));
    setOpen(next);
  };
  return (
    <Dialog.Root open={open} onOpenChange={toggle} modal={!popover}>
      <Dialog.Trigger
        {...tagDialogWarmers}
        ref={trigger}
        className={styles.trigger}
        data-names-link={list}
      >
        {children ?? t(data.title).toLowerCase()}
      </Dialog.Trigger>
      <AnimatePresence>
        {open && (
          <TagDialogContent
            popover={popover}
            trigger={trigger}
            origin={origin}
            className={`${styles.content} ${borderStyles.animatedBorder}`}
            overlayClassName={styles.overlay}
            style={borderStyle(["#f5a9b8", "#ffffff", "#5bcefa"])}
          >
            <Dialog.Title className={styles.title}>
              {t(data.title)}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              {t({
                en: "Other names I go by",
                th: "ชื่ออื่น ๆ ที่ใช้เรียก",
              })}
            </Dialog.Description>
            <ul className={namesStyles.list}>
              {data.names.map((entry) => (
                <li key={entry.name} className={namesStyles.item}>
                  <span className={namesStyles.name}>{entry.name}</span>
                  {entry.reading && (
                    <span className={namesStyles.reading}>{entry.reading}</span>
                  )}
                  {entry.note && (
                    <span className={namesStyles.note}>{t(entry.note)}</span>
                  )}
                </li>
              ))}
            </ul>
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
