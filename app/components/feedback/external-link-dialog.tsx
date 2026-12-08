"use client";

import { IconArrowUpRight } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSiteSettings } from "../settings/site-settings-provider";
import type { PendingLink } from "./external-link-confirmation";

/** Dialog UI for external-link confirmation, loaded on demand to keep Radix and Motion off the first load. */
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
  return (
    <Dialog
      open={pendingLink !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <span className="mb-1 grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <IconArrowUpRight size={16} aria-hidden="true" />
          </span>
          <p className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            {t("External destination", "ลิงก์ภายนอก")}
          </p>
          <DialogTitle>
            {t("Leave this website?", "ออกจากเว็บไซต์นี้หรือไม่?")}
          </DialogTitle>
          <DialogDescription>
            {t(
              "You’re about to visit a website outside of Ryn’s personal site.",
              "คุณกำลังจะไปยังเว็บไซต์ภายนอกเว็บไซต์ส่วนตัวของ Ryn",
            )}
          </DialogDescription>
        </DialogHeader>
        {pendingLink && (
          <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/40 px-3 py-2">
            <span className="text-[10px] tracking-wide text-muted-foreground uppercase">
              {t("Continue to", "ไปยัง")}
            </span>
            <strong className="min-w-0 text-right text-xs font-medium break-all">
              {pendingLink.displayUrl}
            </strong>
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("Stay here", "อยู่ที่นี่")}
          </Button>
          <Button type="button" onClick={onContinue}>
            {t("Continue", "ดำเนินการต่อ")}
            <IconArrowUpRight size={16} aria-hidden="true" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
