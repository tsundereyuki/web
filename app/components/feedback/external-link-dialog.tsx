"use client";

import { useState } from "react";
import { Dialog } from "radix-ui";
import { AnimatePresence, motion } from "motion/react";
import { IconArrowUpRight } from "@tabler/icons-react";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "../settings/site-settings-provider";
import type { PendingLink } from "./external-link-confirmation";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Dialog UI for external-link confirmation, loaded on demand to keep Radix and
 * Motion off the first load.
 *
 * Built on Radix directly with a light fade-and-scale (transform and opacity
 * only, so it runs on the compositor) rather than the shared dialog's 3D flip
 * and blur. The last link stays rendered while the dialog fades out, so the
 * box doesn't jump in size as it closes.
 */
export default function ExternalLinkDialog({
  pendingLink,
  onCancel,
  onContinue,
}: {
  pendingLink: PendingLink | null;
  onCancel: () => void;
  onContinue: () => void;
}) {
  const { t } = useSiteSettings();
  const open = pendingLink !== null;
  const [shown, setShown] = useState(pendingLink);
  if (pendingLink && pendingLink !== shown) setShown(pendingLink);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 isolate z-[80] bg-black/50 supports-backdrop-filter:backdrop-blur-xs"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              />
            </Dialog.Overlay>
            {/* Centers the box with a grid, so its own transform is free to animate. */}
            <div className="pointer-events-none fixed inset-0 z-[80] grid place-items-center p-4">
              <Dialog.Content asChild forceMount>
                <motion.div
                  className="pointer-events-auto relative grid w-full gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 outline-none sm:max-w-md"
                  initial={{
                    opacity: 0,
                    transform: "translateY(8px) scale(0.96)",
                  }}
                  animate={{
                    opacity: 1,
                    transform: "translateY(0px) scale(1)",
                    transition: { duration: 0.22, ease: EASE },
                  }}
                  exit={{
                    opacity: 0,
                    transform: "translateY(4px) scale(0.98)",
                    transition: { duration: 0.14, ease: "easeIn" },
                  }}
                >
                  <div className="flex flex-col gap-2">
                    <span className="mb-1 grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
                      <IconArrowUpRight size={16} aria-hidden="true" />
                    </span>
                    <p className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                      {t("External destination", "ลิงก์ภายนอก")}
                    </p>
                    <Dialog.Title className="font-heading text-base leading-none font-medium">
                      {t("Leave this website?", "ออกจากเว็บไซต์นี้หรือไม่?")}
                    </Dialog.Title>
                    <Dialog.Description className="text-sm text-muted-foreground">
                      {t(
                        "You’re about to visit a website outside of Ryn’s personal site.",
                        "คุณกำลังจะไปยังเว็บไซต์ภายนอกเว็บไซต์ส่วนตัวของ Ryn",
                      )}
                    </Dialog.Description>
                  </div>
                  {shown && (
                    <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/40 px-3 py-2">
                      <span className="text-[10px] tracking-wide text-muted-foreground uppercase">
                        {t("Continue to", "ไปยัง")}
                      </span>
                      <strong className="min-w-0 text-right text-xs font-medium break-all">
                        {shown.displayUrl}
                      </strong>
                    </div>
                  )}
                  <div className="-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" onClick={onCancel}>
                      {t("Stay here", "อยู่ที่นี่")}
                    </Button>
                    <Button type="button" onClick={onContinue}>
                      {t("Continue", "ดำเนินการต่อ")}
                      <IconArrowUpRight size={16} aria-hidden="true" />
                    </Button>
                  </div>
                  <Dialog.Close asChild>
                    <Button
                      variant="ghost"
                      className="absolute top-2 right-2"
                      size="icon-sm"
                    >
                      <XIcon />
                      <span className="sr-only">{t("Close", "ปิด")}</span>
                    </Button>
                  </Dialog.Close>
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
