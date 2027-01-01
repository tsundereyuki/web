/** A soft spring: grows out of its button, settles without a bounce. */
export const GROW_SPRING = {
  type: "spring",
  duration: 0.42,
  bounce: 0.12,
} as const;

/**
 * A centred dialog's transform-origin, as the centre of the button that opened
 * it. 50% of the dialog's box sits at the viewport's centre, so the button is
 * (button − viewport centre) away from that. Used by the flag dialogs and the
 * credits modal, which grow out of their buttons and shrink back into them.
 */
export function originAt(trigger: HTMLElement | null): string {
  if (!trigger) return "50% 50%";
  const box = trigger.getBoundingClientRect();
  const x = box.left + box.width / 2 - window.innerWidth / 2;
  const y = box.top + box.height / 2 - window.innerHeight / 2;
  return `calc(50% + ${x.toFixed(1)}px) calc(50% + ${y.toFixed(1)}px)`;
}
