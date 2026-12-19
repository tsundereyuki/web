"use client";

import { useEffect, useRef, type RefObject } from "react";
import styles from "./scrollbar.module.css";

/** How long the bar stays after the last scroll, hover or drag. */
const LINGER_MS = 900;
const MIN_THUMB = 28;

/**
 * The site's own scrollbar, drawn over the right edge instead of the browser's
 * (which globals.css hides everywhere). Without `target` it follows the page;
 * with one it follows that element and sits on its right edge, so the
 * element's parent needs `position: relative`.
 *
 * It shows while scrolling or when the pointer is over it, and fades out after
 * a moment. Drag the thumb to scroll, or click the track to move a screen at a
 * time. It stays hidden when there's nothing to scroll.
 */
export default function Scrollbar({
  target,
}: {
  target?: RefObject<HTMLElement | null>;
}) {
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trackEl = track.current;
    const thumbEl = thumb.current;
    const scroller = target ? target.current : document.scrollingElement;
    if (!trackEl || !thumbEl || !(scroller instanceof HTMLElement)) return;
    const isPage = !target;
    const viewport = () =>
      isPage ? window.innerHeight : scroller.clientHeight;
    // Moves instantly: the page itself scrolls smoothly (scroll-behavior).
    const scrollTo = (top: number) =>
      scroller.scrollTo({ top, behavior: "instant" });

    let thumbHeight = 0;
    let range = 0;
    let travel = 0;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const view = viewport();
      const total = scroller.scrollHeight;
      range = total - view;
      const trackHeight = trackEl.clientHeight;
      if (range < 1 || trackHeight < 1) {
        trackEl.dataset.hidden = "";
        return;
      }
      delete trackEl.dataset.hidden;
      thumbHeight = Math.max(MIN_THUMB, (trackHeight * view) / total);
      travel = trackHeight - thumbHeight;
      const top = (scroller.scrollTop / range) * travel;
      thumbEl.style.height = `${thumbHeight}px`;
      thumbEl.style.transform = `translateY(${Math.min(travel, Math.max(0, top))}px)`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    let linger: number | undefined;
    const show = () => {
      trackEl.dataset.active = "";
      window.clearTimeout(linger);
      linger = window.setTimeout(() => {
        if (!dragging && !trackEl.matches(":hover"))
          delete trackEl.dataset.active;
      }, LINGER_MS);
    };
    const onScroll = () => {
      schedule();
      show();
    };

    let dragging = false;
    let startY = 0;
    let startTop = 0;
    const onThumbDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      dragging = true;
      startY = event.clientY;
      startTop = scroller.scrollTop;
      thumbEl.setPointerCapture(event.pointerId);
      trackEl.dataset.dragging = "";
      show();
    };
    const onThumbMove = (event: PointerEvent) => {
      if (!dragging || travel <= 0) return;
      scrollTo(startTop + ((event.clientY - startY) * range) / travel);
    };
    const onThumbUp = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      thumbEl.releasePointerCapture(event.pointerId);
      delete trackEl.dataset.dragging;
      show();
    };
    // A click on the track moves a screen towards it, like a native bar.
    const onTrackDown = (event: PointerEvent) => {
      if (event.button !== 0 || event.target !== trackEl) return;
      const thumbTop = thumbEl.getBoundingClientRect().top;
      const page = viewport() * 0.9;
      scrollTo(scroller.scrollTop + (event.clientY < thumbTop ? -page : page));
      show();
    };

    const eventTarget: HTMLElement | Window = isPage ? window : scroller;
    eventTarget.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    thumbEl.addEventListener("pointerdown", onThumbDown);
    thumbEl.addEventListener("pointermove", onThumbMove);
    thumbEl.addEventListener("pointerup", onThumbUp);
    thumbEl.addEventListener("pointercancel", onThumbUp);
    trackEl.addEventListener("pointerdown", onTrackDown);
    trackEl.addEventListener("pointerenter", show);
    trackEl.addEventListener("pointerleave", show);
    // Content that grows or shrinks (new pages, loaded images) changes the size.
    const resize = new ResizeObserver(schedule);
    resize.observe(scroller);
    for (const child of Array.from(
      isPage ? [document.body] : scroller.children,
    ))
      resize.observe(child);
    // Pages swap their content without resizing the body right away.
    const mutations = new MutationObserver(schedule);
    mutations.observe(isPage ? document.body : scroller, {
      childList: true,
      subtree: true,
    });
    measure();

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(linger);
      eventTarget.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      thumbEl.removeEventListener("pointerdown", onThumbDown);
      thumbEl.removeEventListener("pointermove", onThumbMove);
      thumbEl.removeEventListener("pointerup", onThumbUp);
      thumbEl.removeEventListener("pointercancel", onThumbUp);
      trackEl.removeEventListener("pointerdown", onTrackDown);
      trackEl.removeEventListener("pointerenter", show);
      trackEl.removeEventListener("pointerleave", show);
      resize.disconnect();
      mutations.disconnect();
    };
  }, [target]);

  return (
    <div
      ref={track}
      className={target ? styles.element : styles.page}
      data-hidden=""
      aria-hidden="true"
    >
      <div ref={thumb} className={styles.thumb} />
    </div>
  );
}
