import type { Application } from "pixi.js";
import type {
  CubismInternalModel,
  Live2DModel,
} from "untitled-pixi-live2d-engine/cubism";
import { skipUnseen } from "./culling";
import { freeImages, loadModel } from "./load-model";
import { ALWAYS_ON, CUBISM_CORE_URL, toggleTargets } from "./model";

export type Framing = "portrait" | "full";

export type Stage = {
  setToggles: (active: readonly string[]) => void;
  setFraming: (framing: Framing) => void;
  /** Stops drawing, for while it can't be seen. */
  setPaused: (paused: boolean) => void;
  destroy: () => void;
};

/** Where the face sits and how much shows, as shares of the visible body. */
const PORTRAIT = { height: 0.42, top: -0.02 };
const ZOOM = { min: 0.6, max: 4 };
const BLINK_MS = 180;
/** On phones and tablets, leaving the page time to scroll and answer taps. */
const TOUCH_FPS = 30;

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

/** The box around everything the model draws, in its own pixels. */
function visibleBounds(internal: CubismInternalModel) {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  const { coreModel } = internal;
  for (let index = 0; index < coreModel.getDrawableCount(); index++) {
    if (
      !coreModel.getDrawableDynamicFlagIsVisible(index) ||
      coreModel.getDrawableOpacity(index) < 0.05
    )
      continue;
    const vertices = internal.getDrawableVertices(index);
    for (let i = 0; i < vertices.length; i += 2) {
      left = Math.min(left, vertices[i]);
      right = Math.max(right, vertices[i]);
      top = Math.min(top, vertices[i + 1]);
      bottom = Math.max(bottom, vertices[i + 1]);
    }
  }
  return { left, top, width: right - left, height: bottom - top };
}

/**
 * Moves the face. It takes the engine's place because this rig turns its head
 * with ParamHead*, where the engine only knows ParamAngle*, and because
 * VTube Studio expressions stack while Cubism's replace each other.
 *
 * Runs before physics, so hair and cloth follow.
 */
function animate(internal: CubismInternalModel, still: boolean) {
  const { coreModel, focusController } = internal;
  const ids = (
    internal as unknown as {
      idManager: { getId: (id: string) => Parameters<typeof add>[0] };
    }
  ).idManager;
  const add = coreModel.addParameterValueById.bind(coreModel);
  const set = coreModel.setParameterValueById.bind(coreModel);

  const amounts = toggleTargets([]);
  let targets = amounts;
  let last = performance.now();
  let nextBlink = last + 2000;

  let held: Record<string, number> = {};

  internal.updateNaturalMovements = () => {};
  internal.updateFocus = () => {
    const now = performance.now();
    const elapsed = Math.min(now - last, 100);
    last = now;

    const seconds = still ? 0 : now / 1000;
    const { x, y } = focusController;
    const angles = {
      X: x * 26 + Math.sin(seconds * 0.7) * 3,
      Y: y * 24 + Math.sin(seconds * 0.9) * 2,
      Z: x * y * -12 + Math.sin(seconds * 0.5) * 4,
    };
    for (const [axis, value] of Object.entries(angles)) {
      set(ids.getId(`ParamHead${axis}`), value);
      set(ids.getId(`ParamAngle${axis}`), value);
    }
    set(ids.getId("ParamEyeBallX"), x);
    set(ids.getId("ParamEyeBallY"), y);
    set(ids.getId("ParamBreath"), 0.5 - Math.cos(seconds * 1.8) / 2);

    // A blink closes and opens over BLINK_MS, then waits 2 to 6 seconds.
    const blink = (now - nextBlink) / BLINK_MS;
    const open = blink > 0 && blink < 1 ? Math.abs(blink * 2 - 1) : 1;
    if (blink >= 1) nextBlink = now + 2000 + Math.random() * 4000;
    set(ids.getId("ParamEyeLOpen"), open);
    set(ids.getId("ParamEyeROpen"), open);

    const ease = 1 - Math.exp(-elapsed / 90);
    for (const [param, target] of Object.entries(targets)) {
      amounts[param] += (target - amounts[param]) * ease;
      add(ids.getId(param), amounts[param]);
    }
    for (const [param, value] of Object.entries(held))
      set(ids.getId(param), value);
  };

  return {
    setToggles(active: readonly string[]) {
      targets = toggleTargets(active);
    },
    hold(params: Record<string, number>) {
      held = params;
    },
  };
}

/**
 * Draws the model into `host`, which it follows in size. The browser can take
 * the canvas's graphics memory back, as iPads do when short of it. The engine
 * doesn't recover from that, so the canvas is hidden and `onLost` called: what
 * is left of the stage can only be destroyed.
 */
export async function createStage(
  host: HTMLElement,
  url: string,
  signal: AbortSignal,
  onProgress?: (share: number) => void,
  onLost?: () => void,
): Promise<Stage | undefined> {
  await loadCubismCore();
  const [pixi, live2d] = await Promise.all([
    import("pixi.js"),
    import("untitled-pixi-live2d-engine/cubism"),
  ]);
  if (signal.aborted) return;

  pixi.extensions.add(live2d.Live2DPlugin);
  const app: Application = new pixi.Application();
  await app.init({
    resizeTo: host,
    preference: "webgl",
    backgroundAlpha: 0,
    // Costs four times the canvas's memory, and sharp screens don't need it.
    antialias: window.devicePixelRatio < 2,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio, 2),
  });
  if (matchMedia("(pointer: coarse)").matches) app.ticker.maxFPS = TOUCH_FPS;
  const { canvas } = app;
  let ready = false;
  let lost = false;
  const lose = () => {
    lost = true;
    app.ticker.stop();
    canvas.style.display = "none";
    if (ready) onLost?.();
  };
  canvas.addEventListener("webglcontextlost", lose);
  const discard = () => {
    // Destroying the app gives the memory back too.
    canvas.removeEventListener("webglcontextlost", lose);
    app.destroy({ removeView: true }, { children: true });
  };
  if (signal.aborted) {
    discard();
    return;
  }

  let model: Live2DModel<CubismInternalModel>;
  try {
    model = await loadModel(pixi, live2d, url, app.ticker, onProgress);
  } catch (error) {
    discard();
    throw error;
  }
  if (signal.aborted || lost) {
    model.destroy({ texture: true, baseTexture: true });
    discard();
    if (signal.aborted) return;
    throw new Error("The browser took the canvas's graphics memory back.");
  }

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { setToggles, hold } = animate(model.internalModel, reducedMotion);
  app.stage.addChild(model);
  // One update settles which parts are visible before they are measured.
  model.internalModel.update(16, performance.now());
  const body = visibleBounds(model.internalModel);
  // Held only now: the mark below the feet would stretch the bounds.
  hold(ALWAYS_ON);

  let framing: Framing = "full";
  let zoom = 1;
  let pan = { x: 0, y: 0 };
  const layout = () => {
    const { width, height } = app.screen;
    const portrait = framing === "portrait";
    const base = portrait
      ? height / (body.height * PORTRAIT.height)
      : Math.min(height / body.height, width / body.width) * 0.94;
    const scale = base * zoom;
    const top = portrait
      ? -body.height * PORTRAIT.top * base
      : (height - body.height * base) / 2;
    model.scale.set(scale);
    model.position.set(
      width / 2 + pan.x - (body.left + body.width / 2) * scale,
      // Zooming keeps the middle of the stage in place.
      height / 2 + pan.y + (top - height / 2) * zoom - body.top * scale,
    );
  };
  layout();
  app.renderer.on("resize", layout);
  skipUnseen(model.internalModel, () => ({
    left: -model.x / model.scale.x,
    top: -model.y / model.scale.y,
    right: (app.screen.width - model.x) / model.scale.x,
    bottom: (app.screen.height - model.y) / model.scale.y,
  }));

  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let drag: { x: number; y: number } | undefined;

  window.addEventListener(
    "pointermove",
    (event) => {
      if (drag) {
        pan = { x: event.clientX - drag.x, y: event.clientY - drag.y };
        layout();
        return;
      }
      const box = host.getBoundingClientRect();
      const headX =
        box.left + model.x + (body.left + body.width / 2) * model.scale.x;
      const headY =
        box.top + model.y + (body.top + body.height * 0.14) * model.scale.y;
      const clamp = (value: number) => Math.max(-1, Math.min(1, value));
      model.internalModel.focusController.focus(
        clamp((event.clientX - headX) / (box.width / 2)),
        clamp((headY - event.clientY) / (box.height / 2)),
      );
    },
    options,
  );
  document.documentElement.addEventListener(
    "pointerleave",
    () => model.internalModel.focusController.focus(0, 0),
    options,
  );
  host.addEventListener(
    "pointerdown",
    (event) => {
      host.setPointerCapture(event.pointerId);
      drag = { x: event.clientX - pan.x, y: event.clientY - pan.y };
    },
    options,
  );
  for (const type of ["pointerup", "pointercancel"] as const)
    host.addEventListener(type, () => (drag = undefined), options);
  host.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const next = zoom * Math.exp(-event.deltaY / 600);
      zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, next));
      layout();
    },
    { ...options, passive: false },
  );

  host.append(app.canvas);
  ready = true;
  // After the app's own drawing, which has a higher priority.
  app.ticker.addOnce(
    () => freeImages(model),
    undefined,
    pixi.UPDATE_PRIORITY.UTILITY,
  );

  return {
    setToggles,
    setFraming(next) {
      framing = next;
      zoom = 1;
      pan = { x: 0, y: 0 };
      layout();
    },
    setPaused(paused) {
      if (paused || lost) app.ticker.stop();
      else app.ticker.start();
    },
    destroy() {
      listeners.abort();
      // The model leaves the app's ticker, so it goes before the app does.
      model.destroy({ texture: true, baseTexture: true });
      discard();
    },
  };
}
