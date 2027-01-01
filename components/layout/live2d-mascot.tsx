"use client";

import { usePathname, useSearchParams } from "next/navigation";
import {
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { L2D_OPTIONS } from "@/config/l2d";
import type { Stage } from "@/lib/l2d/stage";
import { savesData, whenIdle } from "@/lib/network";
import { findTab } from "@/lib/tabs";
import styles from "./main-frame.module.css";

/** Tablets, either way up, and larger. The smallest iPad is 744px wide. */
const ROOMY = "(min-width: 744px) and (min-height: 500px)";
const subscribe = (update: () => void) => {
  const query = matchMedia(ROOMY);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
};
const RETRY_MS = 5_000;

/** Loads the model, once more if its host drops the first download. */
async function load(host: HTMLElement, signal: AbortSignal) {
  const [{ createStage }, { MODEL_URL, startingToggles }] = await Promise.all([
    import("@/lib/l2d/stage"),
    import("@/lib/l2d/model"),
  ]);
  const create = () => createStage(host, MODEL_URL, signal);
  const stage = await create().catch(async () => {
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    return signal.aborted ? undefined : create();
  });
  stage?.setFraming("portrait");
  stage?.setToggles(startingToggles(L2D_OPTIONS));
  return stage;
}

/**
 * Stays once Home has been seen, hidden and paused on the other tabs, so coming
 * back doesn't load the model again.
 */
function Mascot() {
  const path = usePathname();
  const tab = findTab(useSearchParams()?.get("tab"));
  const home = path === "/" && tab === "home";
  const [wanted, setWanted] = useState(home);
  if (home && !wanted) setWanted(true);
  const host = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>();

  useEffect(() => {
    // Not onSlowConnection(): the browser judges that by past waits, and her own
    // files are slow to start, so loading her once would hide her next time.
    if (!wanted || savesData()) return;
    const abort = new AbortController();
    let created: Stage | undefined;
    // The model is large, so the page comes first.
    const cancel = whenIdle(() => {
      load(host.current!, abort.signal).then(
        (loaded) => {
          if (abort.signal.aborted) return loaded?.destroy();
          created = loaded;
          setStage(loaded);
        },
        // Decorative: the page is the same without her.
        (error) => console.warn("The Live2D model didn't load:", error),
      );
    });
    return () => {
      cancel();
      abort.abort();
      created?.destroy();
      setStage(undefined);
    };
  }, [wanted]);

  useEffect(() => stage?.setPaused(!home), [stage, home]);

  return (
    <div
      ref={host}
      className={styles.mascot}
      data-shown={(stage && home) || undefined}
      data-snow-ignore
      aria-hidden="true"
    />
  );
}

/** The Live2D character in Home's bottom right corner. Not on phones yet. */
export default function Live2dMascot() {
  const shown = useSyncExternalStore(
    subscribe,
    () => matchMedia(ROOMY).matches,
    () => false,
  );
  return shown ? (
    <Suspense fallback={null}>
      <Mascot />
    </Suspense>
  ) : null;
}
