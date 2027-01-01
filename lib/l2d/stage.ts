import { CUBISM_CORE_URL } from "./model";
import type {
  Callbacks,
  Framing,
  Scene,
  SceneOptions,
  Start,
  View,
} from "./scene";

export type { Framing };

export type Stage = Pick<Scene, "setToggles" | "setFraming" | "setPaused"> & {
  /** Whether she looks at the pointer, as she does to begin with, or ahead. */
  setFollowing: (following: boolean) => void;
  destroy: () => void;
};

type Call = {
  [Name in keyof Scene]: { type: Name; args: Parameters<Scene[Name]> };
}[keyof Scene];
export type SceneRequest =
  { type: "start"; canvas: OffscreenCanvas; options: SceneOptions } | Call;
export type SceneReply =
  | { type: "progress"; share: number }
  | { type: "head"; x: number; y: number }
  | { type: "ready" }
  | { type: "lost" }
  | { type: "failed"; error: string };

/** Once a worker has failed, the next try draws on the page instead. */
let workerFailed = false;

let core: Promise<void> | undefined;

/** The engine reads the Cubism Core global while it is being imported. */
function loadCubismCore() {
  core ??= new Promise<void>((resolve, reject) => {
    if ("Live2DCubismCore" in window) return resolve();
    const script = document.createElement("script");
    script.src = CUBISM_CORE_URL;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      core = undefined;
      reject(new Error("The Live2D runtime could not be downloaded."));
    };
    document.head.append(script);
  });
  return core;
}

/** Whether a worker can draw: Safari has been able to since 17. */
function canDrawInWorker() {
  if (!("transferControlToOffscreen" in HTMLCanvasElement.prototype))
    return false;
  try {
    return !!new OffscreenCanvas(1, 1).getContext("webgl2");
  } catch {
    return false;
  }
}

/** Has a worker draw, so the page scrolls and answers taps in the meantime. */
function startWorker(
  canvas: HTMLCanvasElement,
  options: SceneOptions,
  { signal, onProgress, onLost, onHead }: Callbacks,
) {
  const worker = new Worker(new URL("./scene.worker.ts", import.meta.url));
  const send = (request: SceneRequest, transfer: Transferable[] = []) =>
    worker.postMessage(request, transfer);
  const call =
    <Name extends keyof Scene>(type: Name) =>
    (...args: Parameters<Scene[Name]>) =>
      send({ type, args } as Call);

  return new Promise<(Scene & { destroy: () => void }) | undefined>(
    (resolve, reject) => {
      const fail = (message: string) => {
        worker.terminate();
        workerFailed = true;
        reject(new Error(message));
      };
      signal.addEventListener("abort", () => {
        worker.terminate();
        resolve(undefined);
      });
      worker.onerror = (event) =>
        fail(event.message || "The Live2D worker failed.");
      worker.onmessage = ({ data }: MessageEvent<SceneReply>) => {
        if (data.type === "progress") onProgress?.(data.share);
        else if (data.type === "head") onHead?.(data.x, data.y);
        else if (data.type === "lost") onLost?.();
        else if (data.type === "failed") fail(data.error);
        else
          resolve({
            setToggles: call("setToggles"),
            setFraming: call("setFraming"),
            setPaused: call("setPaused"),
            resize: call("resize"),
            look: call("look"),
            pan: call("pan"),
            zoom: call("zoom"),
            // Its canvas and graphics memory go with it.
            destroy: () => worker.terminate(),
          });
      };
      const offscreen = canvas.transferControlToOffscreen();
      send({ type: "start", canvas: offscreen, options }, [offscreen]);
    },
  );
}

/**
 * Draws the model into `host`, which it follows in size. When the browser takes
 * its graphics memory back (see createScene), the canvas is hidden and `onLost`
 * called: what is left of the stage can only be destroyed.
 */
export async function createStage(
  host: HTMLElement,
  url: string,
  start: Start,
  given: Callbacks,
): Promise<Stage | undefined> {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  const view = (): View => ({
    width: Math.max(1, host.clientWidth),
    height: Math.max(1, host.clientHeight),
    resolution: Math.min(window.devicePixelRatio, 2),
  });
  const options: SceneOptions = {
    ...view(),
    url,
    start,
    touch: matchMedia("(pointer: coarse)").matches,
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
  const callbacks: Callbacks = {
    ...given,
    onLost: () => {
      canvas.style.display = "none";
      given.onLost?.();
    },
  };
  let scene: (Scene & { destroy: () => void }) | undefined;
  if (!workerFailed && canDrawInWorker())
    scene = await startWorker(canvas, options, callbacks);
  else {
    await loadCubismCore();
    const { createScene } = await import("./scene");
    scene = await createScene(canvas, options, callbacks);
  }
  if (!scene || given.signal.aborted) {
    scene?.destroy();
    return;
  }
  const { look, pan, zoom, resize, destroy, ...controls } = scene;

  const listeners = new AbortController();
  const listen = { signal: listeners.signal };
  let drag: { x: number; y: number } | undefined;
  let following = true;
  window.addEventListener(
    "pointermove",
    ({ clientX: x, clientY: y }) => {
      if (drag) {
        pan(x - drag.x, y - drag.y);
        drag = { x, y };
        return;
      }
      if (!following) return;
      const box = host.getBoundingClientRect();
      look({ x: x - box.left, y: y - box.top });
    },
    listen,
  );
  document.documentElement.addEventListener(
    "pointerleave",
    () => look(null),
    listen,
  );
  host.addEventListener(
    "pointerdown",
    (event) => {
      host.setPointerCapture(event.pointerId);
      drag = { x: event.clientX, y: event.clientY };
    },
    listen,
  );
  for (const type of ["pointerup", "pointercancel"] as const)
    host.addEventListener(type, () => (drag = undefined), listen);
  host.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      zoom(Math.exp(-event.deltaY / 600));
    },
    { ...listen, passive: false },
  );
  const observer = new ResizeObserver(() => resize(view()));
  observer.observe(host);
  host.append(canvas);

  return {
    ...controls,
    setFollowing(next) {
      following = next;
      if (!following) look(null);
    },
    destroy() {
      listeners.abort();
      observer.disconnect();
      destroy();
      canvas.remove();
    },
  };
}
