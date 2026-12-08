"use client";

import { IconLanguage } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "./site-settings-provider";

/** One icon button that switches to the other language; its name is announced in that language. */
export default function LanguageSwitcher(
  props: React.ComponentProps<typeof Button>,
) {
  const { language, setLanguage } = useSiteSettings();
  const next = language === "th" ? "en" : "th";
  const name = next === "th" ? "เปลี่ยนเป็นภาษาไทย" : "Switch to English";
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      lang={next}
      data-language-toggle
      aria-label={name}
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        setLanguage(next);
      }}
    >
      {/* The navbar's rail sizes items around a fixed 32px icon box. */}
      <span data-icon-box className="grid size-8 shrink-0 place-items-center">
        <IconLanguage size={16} stroke={1.8} aria-hidden="true" />
      </span>
    </Button>
  );
}
