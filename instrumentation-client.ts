import { loadingProgress } from "./lib/loading-progress";

// Runs before React does. Both feed the loading bar over the frame.
if (document.readyState === "complete") loadingProgress.documentLoaded();
else
  window.addEventListener("load", () => loadingProgress.documentLoaded(), {
    once: true,
  });

export function onRouterTransitionStart(url: string) {
  loadingProgress.navigationStarted(url);
}
