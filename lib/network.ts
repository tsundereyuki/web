type NetworkInformation = { saveData?: boolean; effectiveType?: string };

const connection = () =>
  typeof navigator === "undefined"
    ? undefined
    : (navigator as Navigator & { connection?: NetworkInformation }).connection;

/** Data Saver on, where the browser reports it. */
export const savesData = () => Boolean(connection()?.saveData);

/**
 * Data Saver on, or a 2G/3G-class link, where optional downloads would compete
 * with the page itself. Safari and Firefox don't report either, so this is
 * false there; whenIdle() keeps such work out of the page's way instead.
 */
export function onSlowConnection(): boolean {
  return (
    savesData() || /^(?:slow-2g|2g|3g)$/.test(connection()?.effectiveType ?? "")
  );
}

/**
 * Runs `callback` once the page has fully loaded and the browser is idle (at
 * most `timeout` ms after load). Returns a function that cancels it.
 */
export function whenIdle(callback: () => void, timeout = 4000): () => void {
  let cancelIdle = () => {};
  const start = () => {
    // Safari has no requestIdleCallback.
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(callback, { timeout });
      cancelIdle = () => window.cancelIdleCallback(id);
    } else {
      const id = setTimeout(callback, 1000);
      cancelIdle = () => clearTimeout(id);
    }
  };
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
  return () => {
    window.removeEventListener("load", start);
    cancelIdle();
  };
}
