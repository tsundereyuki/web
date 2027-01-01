"use client";

import { AnimatePresence } from "motion/react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Suspense,
  type CSSProperties,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { L2D_OPTIONS, L2D_PLACEMENT } from "@/config/l2d";
import type { Callbacks } from "@/lib/l2d/scene";
import type { Stage } from "@/lib/l2d/stage";
import { savesData, whenIdle } from "@/lib/network";
import { findTab } from "@/lib/tabs";
import { useSiteSettings } from "../settings/site-settings-provider";
import styles from "./live2d-mascot.module.css";
import ModelStatus, { type Status } from "./model-status";

/** All but phones on their side, where the bio fills the screen. */
const ROOMY =
  "(orientation: portrait), (min-width: 744px) and (min-height: 500px)";
const subscribe = (update: () => void) => {
  const query = matchMedia(ROOMY);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
};
const RETRY_MS = 5_000;
/** How long the status stays once she is there, or has failed to load. */
const DONE_MS = 2_000;
/** Times she's put back after the browser took her graphics memory. */
const MAX_REBUILDS = 2;

const { desktop, phone } = L2D_PLACEMENT;
/** Her size and place, for .mascot in live2d-mascot.module.css. */
const PLACEMENT = {
  "--mascot-size": desktop.size,
  "--mascot-x": `${desktop.offset.x}%`,
  "--mascot-y": `${desktop.offset.y}%`,
  "--mascot-phone-size": phone.size,
  "--mascot-phone-x": `${phone.offset.x}%`,
  "--mascot-phone-y": `${phone.offset.y}%`,
} as CSSProperties;

/** Loads the model, once more if its host drops the first download. */
async function load(host: HTMLElement, callbacks: Callbacks) {
  const [{ createStage }, { MODEL_URL, startingToggles }] = await Promise.all([
    import("@/lib/l2d/stage"),
    import("@/lib/l2d/model"),
  ]);
  const start = {
    framing: "portrait",
    toggles: startingToggles(L2D_OPTIONS),
  } as const;
  const create = () => createStage(host, MODEL_URL, start, callbacks);
  return create().catch(async () => {
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    return callbacks.signal.aborted ? undefined : create();
  });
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
  const { followCursor } = useSiteSettings();
  const host = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  const [stage, setStage] = useState<Stage>();
  const [status, setStatus] = useState<Status>();
  const [rebuilds, setRebuilds] = useState(0);

  useEffect(() => {
    // Not onSlowConnection(): the browser judges that by past waits, and her own
    // files are slow to start, so loading her once would hide her next time.
    if (!wanted || savesData()) return;
    const abort = new AbortController();
    let created: Stage | undefined;
    let hide: ReturnType<typeof setTimeout> | undefined;
    const finish = (result: "ready" | "failed") => {
      setStatus(result);
      hide = setTimeout(() => setStatus(undefined), DONE_MS);
    };
    const onProgress = (share: number) => {
      // She still has to be set up once it's all there, so never 100.
      if (!abort.signal.aborted) setStatus(Math.floor(share * 99));
    };
    const onLost = () => {
      if (rebuilds === MAX_REBUILDS) return;
      // Browsers often take it from a page in the background.
      if (document.hidden)
        document.addEventListener("visibilitychange", onLost, {
          once: true,
          signal: abort.signal,
        });
      else setRebuilds(rebuilds + 1);
    };
    // The model is large, so the page comes first.
    const cancel = whenIdle(() => {
      onProgress(0);
      load(host.current!, {
        signal: abort.signal,
        onProgress,
        onLost,
        onHead: (x, y) => {
          if (head.current) head.current.style.translate = `${x}px ${y}px`;
        },
      }).then(
        (loaded) => {
          if (abort.signal.aborted) return loaded?.destroy();
          created = loaded;
          setStage(loaded);
          finish("ready");
        },
        // Decorative: the page is the same without her.
        (error) => {
          console.warn("The Live2D model didn't load:", error);
          if (!abort.signal.aborted) finish("failed");
        },
      );
    });
    return () => {
      cancel();
      abort.abort();
      clearTimeout(hide);
      created?.destroy();
      setStage(undefined);
      setStatus(undefined);
    };
  }, [wanted, rebuilds]);

  useEffect(() => stage?.setPaused(!home), [stage, home]);
  useEffect(() => stage?.setFollowing(followCursor), [stage, followCursor]);

  return (
    <>
      <div
        ref={host}
        className={styles.mascot}
        style={PLACEMENT}
        data-shown={(stage && home) || undefined}
        data-snow-ignore
        aria-hidden="true"
      >
        <span ref={head} className={styles.head} data-chibi-perch="" />
      </div>
      <AnimatePresence>
        {home && status !== undefined && <ModelStatus status={status} />}
      </AnimatePresence>
    </>
  );
}

/**
 * The Live2D character at the bottom of Home (.mascot in
 * live2d-mascot.module.css). Turned off in the settings, she isn't loaded.
 */
export default function Live2dMascot() {
  const { model } = useSiteSettings();
  const shown = useSyncExternalStore(
    subscribe,
    () => matchMedia(ROOMY).matches,
    () => false,
  );
  return shown && model ? (
    <Suspense fallback={null}>
      <Mascot />
    </Suspense>
  ) : null;
}
