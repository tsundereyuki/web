export type Theme = "dark" | "light";

export const THEME_KEY = "rynnie.theme";
export const DEFAULT_THEME: Theme = "dark";
/** Browser chrome colour for each theme (the page background outside the frame). */
export const THEME_COLORS: Record<Theme, string> = {
  dark: "#0d0b0a",
  light: "#ece8e3",
};

export function parseTheme(value: string | null | undefined): Theme {
  return value === "light" || value === "dark" ? value : DEFAULT_THEME;
}

/**
 * Runs in <head> before the first paint: applies the saved theme so a light
 * visitor never sees a dark flash, and marks Instagram's in-app browser so the
 * frame can draw a thicker outline there. Kept dependency-free and stringified
 * into an inline script; it must stay in step with applyTheme below.
 */
export const themeBootScript = `(function(){var d=document.documentElement;if(/\\bInstagram\\b/i.test(navigator.userAgent))d.dataset.inApp="instagram";try{var t=localStorage.getItem(${JSON.stringify(
  THEME_KEY,
)});t=t==="light"?"light":"dark";d.dataset.theme=t;d.classList.toggle("dark",t==="dark");d.classList.toggle("light",t==="light");var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="light"?${JSON.stringify(
  THEME_COLORS.light,
)}:${JSON.stringify(THEME_COLORS.dark)})}catch(e){}})();`;

/** Applies a theme to <html>: the attribute and class the CSS keys on (globals.css sets color-scheme from it). */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLORS[theme]);
}
