"use client";

import { useSyncExternalStore } from "react";

const DESKTOP = "(min-width: 768px) and (hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DESKTOP);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * True with a mouse on a wide screen: tag dialogs open there as a popup
 * above the tag instead of a centred modal. Pass `modal={!popover}` to
 * Dialog.Root so the page stays usable around it.
 */
export function useTagPopover() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
}
