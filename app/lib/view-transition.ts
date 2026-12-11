import { flushSync } from "react-dom";

/**
 * Runs a React state update inside a View Transition, so text that changes
 * (and the layout it pushes around) animates instead of jumping: the old and
 * new text crossfade, and elements with a view-transition-name slide and
 * resize to their new place (see "Smooth text changes" in globals.css).
 *
 * Falls back to a plain update where the API is missing or the visitor
 * prefers reduced motion.
 */
export function withViewTransition(update: () => void) {
  if (
    typeof document === "undefined" ||
    !document.startViewTransition ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    update();
    return;
  }
  // flushSync renders the change inside the callback, so the browser captures
  // the new state rather than the old one twice.
  document.startViewTransition(() => flushSync(update));
}
