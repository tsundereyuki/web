"use client";

import {
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { Dialog } from "radix-ui";
import {
  arrow,
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
} from "@floating-ui/react-dom";
import { GROW_SPRING } from "@/app/lib/dialog-origin";
import borderStyles from "./dialog-border.module.css";
import styles from "./tag-dialog.module.css";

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

/**
 * The open part of a markdown tag's dialog (<Flag>, <Location>, <game>,
 * <names>). On a phone it's a centred modal that grows out of the tag; with
 * a mouse it's a popup above the tag (below, when there's no room) with an
 * arrow pointing at it. Render it inside `{open && …}` under AnimatePresence.
 */
export function TagDialogContent({
  popover,
  trigger,
  origin,
  className,
  overlayClassName,
  style,
  onCloseAutoFocus,
  width = 320,
  children,
}: {
  popover: boolean;
  trigger: RefObject<HTMLElement | null>;
  /** The modal's transform-origin, from originAt() when it was toggled. */
  origin: string;
  /** The card's own classes (its look, width and padding). */
  className: string;
  overlayClassName: string;
  /** The card's style, such as the animated border's colors. */
  style?: CSSProperties;
  onCloseAutoFocus?: (event: Event) => void;
  /** The popup's width in px (the modal sizes itself in CSS). */
  width?: number;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [arrowElement, setArrowElement] = useState<HTMLDivElement | null>(null);
  const {
    refs: { setReference, setFloating },
    floatingStyles,
    placement,
    middlewareData,
  } = useFloating({
    placement: "top",
    strategy: "fixed",
    middleware: [
      offset(12),
      flip({ padding: 12 }),
      shift({ padding: 12 }),
      arrow({ element: arrowElement, padding: 14 }),
    ],
    whileElementsMounted: autoUpdate,
  });
  useLayoutEffect(() => {
    setReference(trigger.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the trigger ref is stable
  }, [setReference]);

  if (!popover) {
    const hidden = reduced
      ? { opacity: 0 }
      : { opacity: 0, scale: 0.12, filter: "blur(6px)" };
    return (
      <Dialog.Portal forceMount>
        <Dialog.Overlay forceMount asChild>
          <motion.div
            className={overlayClassName}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
        </Dialog.Overlay>
        <Dialog.Content forceMount asChild onCloseAutoFocus={onCloseAutoFocus}>
          <motion.div
            className={className}
            style={{ transformOrigin: origin, ...style }}
            initial={hidden}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={hidden}
            transition={reduced ? { duration: 0.15 } : GROW_SPRING}
          >
            {children}
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    );
  }

  const below = placement.startsWith("bottom");
  const arrowX = middlewareData.arrow?.x;
  const hidden = reduced
    ? { opacity: 0 }
    : {
        opacity: 0,
        scale: 0.5,
        y: below ? -8 : 8,
        filter: "blur(4px)",
      };
  return (
    <Dialog.Portal forceMount>
      <Dialog.Content
        forceMount
        asChild
        onCloseAutoFocus={onCloseAutoFocus}
        // Clicking the tag again closes it through the trigger, not here.
        onInteractOutside={(event) => {
          if (trigger.current?.contains(event.target as Node))
            event.preventDefault();
        }}
      >
        <div
          ref={setFloating}
          className={styles.floating}
          style={{
            ...floatingStyles,
            width: `min(${width}px, calc(100vw - 24px))`,
          }}
          data-tag-popover={below ? "below" : "above"}
        >
          <motion.div
            className={styles.motion}
            // Grows out of the arrow's tip.
            style={{
              transformOrigin: `${arrowX == null ? "50%" : `${arrowX + 7}px`} ${below ? "0%" : "100%"}`,
            }}
            initial={hidden}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={hidden}
            transition={reduced ? { duration: 0.12 } : GROW_SPRING}
          >
            <div className={`${className} ${styles.card}`} style={style}>
              {children}
            </div>
            <div
              ref={setArrowElement}
              aria-hidden
              // The same turning outline as the card, on its two outer edges.
              className={`${styles.arrow} ${borderStyles.animatedBorder}`}
              data-side={below ? "top" : "bottom"}
              style={{ ...style, left: arrowX }}
            />
          </motion.div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
