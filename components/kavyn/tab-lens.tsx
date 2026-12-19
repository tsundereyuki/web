"use client";

import {
  useState,
  type ComponentType,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const SPRING = { type: "spring", stiffness: 420, damping: 32 } as const;
const TEXT_SPRING = { type: "spring", stiffness: 420, damping: 26 } as const;
const INSTANT = { duration: 0 } as const;
// Motion runs opacity on the browser's animation clock and width on its frame
// loop; an onUpdate handler keeps both on the frame loop so they stay in step.
const keepOnFrameLoop = () => {};

export type TabLensItem =
  | string
  | {
      /** Visible name. */
      label: ReactNode;
      /** Accessible name, when the label is hidden or says less. */
      name?: string;
      /** Renders the item as a link (with `linkAs`) instead of a button. */
      href?: string;
      icon?: ReactNode;
      /** Hides the label (animated), leaving only the icon. */
      collapsed?: boolean;
      key?: string;
      style?: CSSProperties;
    };

type LinkLike = ComponentType<{
  href: string;
  className?: string;
  children?: ReactNode;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  onPointerEnter?: (event: React.PointerEvent<HTMLAnchorElement>) => void;
  onFocus?: (event: React.FocusEvent<HTMLAnchorElement>) => void;
  onBlur?: () => void;
  "aria-current"?: "page";
  "aria-label"?: string;
  "data-lens-item"?: string;
  style?: CSSProperties;
}>;

/**
 * Tab Lens (kavynUI), reworked after cosmin.gg's navbar: each item has its
 * own pill, and only the current item's shows (it fades and scales in; the
 * timing lives in the lens class). Hovering an item doesn't move the pill;
 * the item gets its own faint hover fill instead (also in CSS). Without the
 * magnifier and the active-item dot, and with the site's
 * colour tokens in place of kavynUI's (panel → card, line2 → border,
 * tx → foreground, mute → muted-foreground).
 *
 * Plain string items work as in kavynUI. Object items can also be links with
 * an icon, and `index` makes the active item controlled (e.g. by the route).
 * `children` sit at the end of the bar, outside the lens.
 */
export default function TabLens({
  items = ["Product", "Customers", "Changelog", "Docs"],
  defaultIndex = 0,
  index,
  onChange,
  linkAs: LinkAs = "a" as unknown as LinkLike,
  className = "flex rounded-full border border-border bg-card p-1",
  itemClassName = "px-4 py-2 text-sm",
  lensClassName = "rounded-full border border-foreground/10 bg-foreground/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,.08),0_4px_14px_rgba(0,0,0,.4)]",
  cssLabels = false,
  labelWrapClassName,
  labelClassName,
  style,
  "aria-label": ariaLabel,
  children,
}: {
  items?: TabLensItem[];
  defaultIndex?: number;
  /** The active item, when the parent owns it. */
  index?: number;
  onChange?: (index: number, event: MouseEvent<HTMLElement>) => void;
  linkAs?: LinkLike;
  className?: string;
  itemClassName?: string;
  lensClassName?: string;
  /**
   * Keep labels mounted and let CSS animate them: each label's wrapper
   * (`labelWrapClassName`) gets `data-open` while its label shows. See the
   * site navbar for an example.
   */
  cssLabels?: boolean;
  labelWrapClassName?: string;
  labelClassName?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  children?: ReactNode;
}) {
  const reducedMotion = useReducedMotion() ?? false;
  const [own, setOwn] = useState(defaultIndex);
  const active = index ?? own;
  const spring = reducedMotion ? INSTANT : SPRING;
  const textSpring = reducedMotion ? INSTANT : TEXT_SPRING;

  return (
    <nav
      className={`relative ${className}`}
      style={style}
      aria-label={ariaLabel}
    >
      {items.map((raw, i) => {
        const item = typeof raw === "string" ? { label: raw } : raw;
        const key =
          item.key ?? item.href ?? (typeof raw === "string" ? raw : String(i));
        const isActive = active === i;
        const body = (
          <>
            {/* Every tab has its pill; only the current one's shows. */}
            <span
              aria-hidden="true"
              data-lens
              data-on={isActive || undefined}
              className={`pointer-events-none absolute inset-0 scale-[0.86] opacity-0 transition-[opacity,scale] duration-(--lens-duration,0.62s) ease-(--lens-ease,ease-out) data-on:scale-100 data-on:opacity-100 ${lensClassName}`}
            />
            <motion.span
              className="relative inline-flex items-center"
              animate={{
                color: isActive
                  ? "var(--lens-active, var(--foreground))"
                  : "var(--lens-idle, var(--muted-foreground))",
              }}
              transition={textSpring}
            >
              {item.icon}
              {cssLabels ? (
                <span
                  className={labelWrapClassName}
                  data-open={!item.collapsed || undefined}
                >
                  <span className={labelClassName} data-lens-label>
                    {item.label}
                  </span>
                </span>
              ) : (
                <AnimatePresence initial={false}>
                  {!item.collapsed && (
                    <motion.span
                      key="label"
                      className="block overflow-hidden"
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: "auto", opacity: 1 }}
                      exit={{ width: 0, opacity: 0 }}
                      transition={spring}
                      onUpdate={keepOnFrameLoop}
                    >
                      <span
                        className={`flex w-max items-center whitespace-nowrap ${item.icon ? "pl-1.5" : ""}`}
                        data-lens-label
                      >
                        {item.label}
                      </span>
                    </motion.span>
                  )}
                </AnimatePresence>
              )}
            </motion.span>
          </>
        );
        const handlers = {
          onClick: (event: MouseEvent<HTMLElement>) => {
            if (index === undefined) setOwn(i);
            onChange?.(i, event);
          },
        };
        const itemClass = `relative inline-flex items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring ${itemClassName}`;
        const element = item.href ? (
          <LinkAs
            key={key}
            href={item.href}
            className={itemClass}
            aria-current={isActive ? "page" : undefined}
            aria-label={item.name}
            data-lens-item={item.href}
            style={item.style}
            {...handlers}
          >
            {body}
          </LinkAs>
        ) : (
          <button
            key={key}
            type="button"
            className={itemClass}
            aria-current={isActive ? "page" : undefined}
            aria-label={item.name}
            style={item.style}
            {...handlers}
          >
            {body}
          </button>
        );
        return element;
      })}
      {children}
    </nav>
  );
}
