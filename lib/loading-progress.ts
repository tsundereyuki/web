/**
 * What the loading bar (components/layout/loading-progress.tsx) follows: the
 * first page load, then each page change. A browser gives no percentage for
 * either, only when they start and end, so the bar estimates in between.
 */

export type Loading = {
  /** Counts loads, so each one gets a new bar that starts from the left. */
  id: number;
  loading: boolean;
};

/** Before React is running, the page is loading. */
export const FIRST_LOAD: Loading = { id: 0, loading: true };

/** Gives up on a load that never reports its end. */
const TIMEOUT_MS = 30_000;

const BASE = "http://site";
/** An address without its origin or hash, which load nothing. */
const pageOf = (url: string) => {
  const { pathname, search } = new URL(url, BASE);
  return pathname + search;
};

export function createLoadingProgress() {
  const listeners = new Set<() => void>();
  let state = FIRST_LOAD;
  let kind: "document" | "navigation" = "document";
  let shown: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const publish = (next: Loading) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const finish = () => {
    clearTimeout(timer);
    if (state.loading) publish({ ...state, loading: false });
  };

  return {
    getSnapshot: () => state,
    getServerSnapshot: () => FIRST_LOAD,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** The browser has everything the first page asked for. */
    documentLoaded() {
      if (kind === "document") finish();
    },
    /** The router has started going to `url`. */
    navigationStarted(url: string) {
      if (pageOf(url) === shown) {
        // Already there: a hash link, or back before the last one arrived.
        if (kind === "navigation") finish();
        return;
      }
      kind = "navigation";
      clearTimeout(timer);
      timer = setTimeout(finish, TIMEOUT_MS);
      publish({ id: state.id + 1, loading: true });
    },
    /** `url` is now on screen. */
    pageShown(url: string) {
      shown = pageOf(url);
      if (kind === "navigation") finish();
    },
  };
}

export const loadingProgress = createLoadingProgress();
