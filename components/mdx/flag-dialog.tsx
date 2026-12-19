"use client";

import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Dialog } from "radix-ui";
import { XIcon } from "@curet/icons";
import { useOptionalSiteSettings } from "@/app/components/settings/site-settings-provider";
import { GROW_SPRING as SPRING, originAt } from "@/app/lib/dialog-origin";
import styles from "./flag-dialog.module.css";
import { gradientFor, IDENTITIES, type Identity } from "./identities";
import { borderStyle } from "./dialog-border";
import borderStyles from "./dialog-border.module.css";

type Text = { en: string; th: string };

// Re-exported for the tests and older imports; the table lives in ./identities.
export { IDENTITIES, type Identity };

/**
 * The flag (and its text, when given) as a button that opens a short
 * explanation of the identity, crediting pronouns.page at the bottom.
 */
export default function FlagDialog({
  identity,
  graphic,
  children,
}: {
  identity: Identity;
  graphic: ReactNode;
  children?: ReactNode;
}) {
  const settings = useOptionalSiteSettings();
  const t = (text: Text) => (settings?.language === "th" ? text.th : text.en);
  const { name, aka, summary, href } = IDENTITIES[identity];
  const reduced = useReducedMotion();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // Measured when it opens (and again when it closes, in case the page scrolled).
  const [origin, setOrigin] = useState("50% 50%");
  const toggle = (next: boolean) => {
    setOrigin(originAt(trigger.current));
    setOpen(next);
  };
  const label = t({ en: `What ${name.en} means`, th: `${name.th} คืออะไร` });
  // Grows out of the word (and shrinks back into it); a plain fade when motion is reduced.
  const hidden = reduced
    ? { opacity: 0 }
    : { opacity: 0, scale: 0.12, filter: "blur(6px)" };
  return (
    <Dialog.Root open={open} onOpenChange={toggle}>
      <Dialog.Trigger
        ref={trigger}
        className={styles.trigger}
        data-flag-link={identity}
        data-flag-text={children ? "" : undefined}
        // With text, the text names the button; a bare flag needs a name.
        aria-label={children ? undefined : label}
        title={label}
      >
        {graphic}
        {children && <> {children}</>}
      </Dialog.Trigger>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay forceMount asChild>
              <motion.div
                className={styles.overlay}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              />
            </Dialog.Overlay>
            <Dialog.Content forceMount asChild>
              <motion.div
                className={`${styles.content} ${borderStyles.animatedBorder}`}
                // Turns through the identity's flag colors.
                style={{
                  transformOrigin: origin,
                  ...borderStyle(
                    gradientFor(IDENTITIES[identity].stripes).split(", "),
                  ),
                }}
                initial={hidden}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={hidden}
                transition={reduced ? { duration: 0.15 } : SPRING}
              >
                <div className={styles.heading}>
                  {graphic}
                  <div>
                    <Dialog.Title className={styles.title}>
                      {t(name)}
                    </Dialog.Title>
                    {aka && <p className={styles.aka}>{t(aka)}</p>}
                  </div>
                </div>
                <Dialog.Description className={styles.summary}>
                  {t(summary)}
                </Dialog.Description>
                <p className={styles.note}>
                  {t({
                    en: "Labels are personal: only the person using one decides what it means for them.",
                    th: "คำเรียกเหล่านี้เป็นเรื่องส่วนตัว มีแค่คนที่ใช้คำนั้นที่เป็นคนตัดสินว่ามันหมายถึงอะไรสำหรับตัวเอง",
                  })}
                </p>
                <p className={styles.credit}>
                  {t({ en: "Summarized from ", th: "สรุปจาก" })}
                  <a href={href} target="_blank" rel="noreferrer">
                    {t({
                      en: "pronouns.page's dictionary of queer terminology",
                      th: "พจนานุกรมคำศัพท์ queer ของ pronouns.page",
                    })}
                  </a>
                  {t({ en: ".", th: "" })}
                </p>
                <Dialog.Close
                  className={styles.close}
                  aria-label={t({ en: "Close", th: "ปิด" })}
                >
                  <XIcon size={16} aria-hidden />
                </Dialog.Close>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
