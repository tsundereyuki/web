/** Browser chrome colour: the page background outside the frame. */
export const THEME_COLOR = "#000000";

/**
 * Runs in <head> before the first paint: marks Instagram's in-app browser so
 * the frame can draw a thicker outline there. Kept dependency-free and
 * stringified into an inline script.
 */
export const bootScript = `(function(){if(/\\bInstagram\\b/i.test(navigator.userAgent))document.documentElement.dataset.inApp="instagram"})();`;
