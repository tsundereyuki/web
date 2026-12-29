"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

const MIN_ZOOM = 0.5;

/**
 * Shrinks its content (never enlarges it) so it fits the height it is given,
 * for pages that cannot scroll.
 *
 * It uses CSS `zoom` rather than a transform, so the content still fills the
 * full width and only text, spacing and fixed sizes get smaller. Parts whose
 * height follows their width (like the square contribution graph) don't shrink
 * with zoom, so height isn't proportional to zoom: the right value is found with
 * a couple of secant steps, all before paint, so the page never jumps.
 */
export default function FitToHeight({
  children,
  className,
  contentClassName,
}: {
  children: ReactNode;
  className?: string;
  /** Classes for the inner box that gets zoomed, e.g. to centre or lay it out. */
  contentClassName?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const outer = frame.current;
    const inner = content.current;
    if (!outer || !inner) return;
    const heightAt = (zoom: number) => {
      inner.style.zoom = String(zoom);
      return inner.getBoundingClientRect().height;
    };
    const fit = () => {
      const available = outer.clientHeight;
      if (available <= 0) return;
      let zoom = 1;
      let height = heightAt(1);
      if (height > available) {
        // Secant steps on height(zoom) towards height = available.
        let previousZoom = 1;
        let previousHeight = height;
        zoom = Math.max(MIN_ZOOM, available / height);
        height = heightAt(zoom);
        for (let step = 0; step < 6; step++) {
          if (Math.abs(height - available) <= 1) break;
          const slope = (previousHeight - height) / (previousZoom - zoom);
          if (!(slope > 0)) break;
          previousZoom = zoom;
          previousHeight = height;
          zoom = Math.min(
            1,
            Math.max(MIN_ZOOM, zoom + (available - height) / slope),
          );
          height = heightAt(zoom);
        }
        // Rounding can leave a pixel over; step down until it fits.
        while (height > available + 0.5 && zoom > MIN_ZOOM) {
          zoom = Math.max(MIN_ZOOM, zoom - 0.005);
          height = heightAt(zoom);
        }
      }
      // Round down so the applied zoom never overshoots the fitted one.
      const value = zoom < 1 ? String(Math.floor(zoom * 1000) / 1000) : "";
      inner.style.zoom = value;
      outer.dataset.fitScale = value || "1";
    };
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    observer.observe(inner);
    fit();
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={frame} className={className}>
      <div ref={content} className={contentClassName}>
        {children}
      </div>
    </div>
  );
}
