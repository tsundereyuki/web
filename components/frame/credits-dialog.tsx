"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { Dialog } from "radix-ui";
import { useSiteSettings } from "../settings/site-settings-provider";
import { lazyPanel } from "../layout/lazy-panel";
import styles from "./main-frame.module.css";

// The panel and its list load when first wanted: on hover, focus or press of
// the link, so they are usually in by the time it opens.
const { Panel: CreditsPanel, warmers } = lazyPanel(() =>
  import("./credits-panel").then((mod) => mod.default),
);

/**
 * "Credits", in the gap under the frame's bottom-right corner. It opens a
 * panel listing everything the site is built on, in the site's language, with
 * a link to the docs' Credits page. The panel slides in along the frame's
 * right edge as part of the outer border (.creditsPanel), over a blurred page; Escape, the close button or a click outside closes it.
 */
export default function CreditsDialog() {
  const { t } = useSiteSettings();
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen} modal={false}>
      <Dialog.Trigger
        className={`${styles.frameLink} ${styles.credits}`}
        {...warmers}
      >
        {t("credits", "เครดิต")}
      </Dialog.Trigger>
      <AnimatePresence>
        {open && <CreditsPanel key="credits" onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </Dialog.Root>
  );
}
