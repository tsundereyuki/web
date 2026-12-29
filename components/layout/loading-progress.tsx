"use client";

import { Suspense, useEffect, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { loadingProgress } from "@/lib/loading-progress";
import styles from "./main-frame.module.css";

/** Reads search params, so it sits in its own Suspense boundary. */
function PageReporter() {
  const path = usePathname();
  const search = useSearchParams()?.toString();
  useEffect(
    () => loadingProgress.pageShown(search ? `${path}?${search}` : path),
    [path, search],
  );
  return null;
}

/**
 * The loading bar in the outer border, above the frame. It's in the server's
 * HTML and moves by CSS alone, so it already runs while the scripts load.
 */
export default function LoadingProgress() {
  const { id, loading } = useSyncExternalStore(
    loadingProgress.subscribe,
    loadingProgress.getSnapshot,
    loadingProgress.getServerSnapshot,
  );
  return (
    <>
      <Suspense fallback={null}>
        <PageReporter />
      </Suspense>
      <span
        key={id}
        className={styles.loadingProgress}
        data-loading={loading || undefined}
      />
    </>
  );
}
