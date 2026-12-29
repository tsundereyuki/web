"use client";

import { useEffect, useState, type ComponentType } from "react";

/**
 * A component whose code loads apart from the page, for things that only show
 * after a press (dialogs, panels). Spread `warmers` on whatever opens it, so
 * the code is on its way before the press lands.
 *
 * Unlike next/dynamic it renders at once when its code is already in, with no
 * Suspense fallback in between, and a failed download leaves it closed (and is
 * tried again on the next press) rather than taking the page down.
 */
export function lazyPanel<Props extends object>(
  load: () => Promise<ComponentType<Props>>,
) {
  let Loaded: ComponentType<Props> | undefined;
  let pending: Promise<void> | undefined;
  const warm = () =>
    (pending ??= load().then(
      (component) => {
        Loaded = component;
      },
      () => {
        pending = undefined;
      },
    ));

  function LazyPanel(props: Props) {
    const [Panel, setPanel] = useState(() => Loaded);
    useEffect(() => {
      if (Panel) return;
      let mounted = true;
      void warm().then(() => {
        if (mounted) setPanel(() => Loaded);
      });
      return () => {
        mounted = false;
      };
    }, [Panel]);
    return Panel ? <Panel {...props} /> : null;
  }

  const start = () => void warm();
  return {
    Panel: LazyPanel,
    warm: start,
    warmers: { onPointerEnter: start, onPointerDown: start, onFocus: start },
  };
}
