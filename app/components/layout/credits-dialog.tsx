"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Dialog } from "radix-ui";
import { XIcon } from "@curet/icons";
import { useSiteSettings } from "../settings/site-settings-provider";
import Scrollbar from "./scrollbar";
import { CREDIT_SECTIONS } from "../../lib/credits";
import { docsHome } from "../../lib/i18n";
import { rememberDocsReturn } from "../../lib/docs-return";
import styles from "./main-frame.module.css";

/**
 * "Credits", in the gap under the frame's bottom-right corner. It opens a
 * panel listing everything the site is built on, in the site's language, with
 * a link to the docs' Credits page. The panel slides in along the frame's
 * right edge as part of the outer border (.creditsPanel), over a blurred page; Escape, the close button or a click outside closes it.
 */
export default function CreditsDialog() {
  const { language, t } = useSiteSettings();
  const reduced = useReducedMotion();
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // Off the right edge of the screen, the frame's corner pieces included.
  const hidden = reduced ? { opacity: 0 } : { x: "115%" };
  return (
    <Dialog.Root open={open} onOpenChange={setOpen} modal={false}>
      <Dialog.Trigger className={`${styles.frameLink} ${styles.credits}`}>
        {t("credits", "เครดิต")}
      </Dialog.Trigger>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            {/* Blurs the page behind the panel; a click on it closes. */}
            <motion.div
              aria-hidden
              className={`${styles.creditsBackdrop} backdrop-blur-md`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => setOpen(false)}
            />
            <Dialog.Content forceMount asChild>
              <motion.div
                className={styles.creditsPanel}
                initial={hidden}
                animate={reduced ? { opacity: 1 } : { x: 0 }}
                exit={hidden}
                transition={
                  reduced
                    ? { duration: 0.15 }
                    : { type: "spring", stiffness: 380, damping: 38 }
                }
              >
                <div className={styles.creditsHeader}>
                  <Dialog.Title className={styles.creditsTitle}>
                    {t("Credits", "เครดิต")}
                  </Dialog.Title>
                  <Dialog.Description className={styles.creditsIntro}>
                    {t(
                      "This site is built on a lot of other people's work. Thank you to everyone below.",
                      "เว็บนี้สร้างขึ้นจากผลงานของคนอื่นอีกมากมาย ขอบคุณทุกคนด้านล่างนี้",
                    )}
                  </Dialog.Description>
                </div>
                {/* The list scrolls inside, with the site's own scrollbar. */}
                <div className={styles.creditsScroll}>
                  <div ref={list} className={styles.creditsBody}>
                    {CREDIT_SECTIONS.map((section) => (
                      <section key={section.title.en}>
                        <h3>{section.title[language]}</h3>
                        <ul>
                          {section.items.map((item) => (
                            <li key={item.name}>
                              <span
                                className={`${styles.creditName} normal-case`}
                              >
                                <a
                                  href={item.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {item.name}
                                </a>
                                {item.license && <small>{item.license}</small>}
                                {item.links?.map((link) => (
                                  <a
                                    key={link.href}
                                    href={link.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.creditServer}
                                  >
                                    {link.label}
                                  </a>
                                ))}
                              </span>
                              <span className={styles.creditUse}>
                                {item.use[language]}
                                {item.by && (
                                  <span className="normal-case">
                                    {" "}
                                    · {item.by}
                                  </span>
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {section.note && <p>{section.note[language]}</p>}
                      </section>
                    ))}
                    <p>
                      <a
                        href={`${docsHome(language)}/credits`}
                        onClick={() =>
                          rememberDocsReturn(
                            `${window.location.pathname}${window.location.search}`,
                          )
                        }
                      >
                        {t(
                          "The full list, with licenses, is in the docs →",
                          "รายการเต็มพร้อมสัญญาอนุญาตอยู่ในเอกสาร →",
                        )}
                      </a>
                    </p>
                  </div>
                  <Scrollbar target={list} />
                </div>
                <Dialog.Close
                  className={styles.creditsClose}
                  aria-label={t("Close", "ปิด")}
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
