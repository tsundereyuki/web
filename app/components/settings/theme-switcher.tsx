"use client";

import { useSyncExternalStore } from "react";
import { IconMoon, IconSun } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_THEME,
  THEME_KEY,
  applyTheme,
  parseTheme,
  type Theme,
} from "../../lib/theme";
import { withViewTransition } from "../../lib/view-transition";
import { useOptionalSiteSettings } from "./site-settings-provider";

const CHANGE_EVENT = "rynnie-theme-change";

// The boot script in <head> has already applied the saved theme, so <html> is
// the source of truth.
function getSnapshot(): Theme {
  return parseTheme(document.documentElement?.dataset?.theme);
}
function getServerSnapshot(): Theme {
  return DEFAULT_THEME;
}
function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_KEY && event.key !== null) return;
    applyTheme(parseTheme(event.newValue));
    listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setTheme = (next: Theme) => {
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* The choice still applies for this visit. */
    }
    withViewTransition(() => {
      applyTheme(next);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    });
  };
  return { theme, setTheme };
}

/** One icon button that switches between the dark and light themes. */
export default function ThemeSwitcher({
  language,
  ...props
}: React.ComponentProps<typeof Button> & {
  /** The label language where there are no site settings (the docs). */
  language?: string;
}) {
  const { theme, setTheme } = useTheme();
  const settings = useOptionalSiteSettings();
  const t =
    settings?.t ??
    ((english: string, thai: string) => (language === "th" ? thai : english));
  const next: Theme = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? IconSun : IconMoon;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      data-theme-toggle
      aria-label={
        next === "light"
          ? t("Switch to light theme", "เปลี่ยนเป็นธีมสว่าง")
          : t("Switch to dark theme", "เปลี่ยนเป็นธีมมืด")
      }
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        setTheme(next);
      }}
    >
      {/* The navbar's rail sizes items around a fixed 32px icon box. */}
      <span data-icon-box className="grid size-8 shrink-0 place-items-center">
        <Icon size={16} stroke={1.8} aria-hidden="true" />
      </span>
    </Button>
  );
}
