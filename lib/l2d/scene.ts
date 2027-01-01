import type {
  CubismInternalModel,
  Live2DModel,
} from "untitled-pixi-live2d-engine/cubism";
import { createRenderer, type Placement } from "./draw";
import { loadModel } from "./load-model";
import { ALWAYS_ON, toggleTargets } from "./model";

export type Framing = "portrait" | "full";

export type View = {
  /** In CSS pixels. */
  width: number;
  height: number;
  /** Device pixels for each of those. */
  resolution: number;
};

/** How the model is from the first time it is drawn. */
export type Start = { framing: Framing; toggles: readonly string[] };

export type SceneOptions = View & {
  url: string;
  start: Start;
  /** A phone or tablet. */
  touch: boolean;
  reducedMotion: boolean;
};

export type Callbacks = {
  signal: AbortSignal;
  onProgress?: (share: number) => void;
  /** The browser took the graphics memory back (see createScene). */
  onLost?: () => void;
  /** Where the top of the head is on the canvas, each time it moves. */
  onHead?: (x: number, y: number) => void;
};

/** What can be asked of the model, wherever it is drawn. */
export type Scene = {
  setToggles: (active: readonly string[]) => void;
  setFraming: (framing: Framing) => void;
  /** Stops drawing, for while it can't be seen. */
  setPaused: (paused: boolean) => void;
  resize: (view: View) => void;
  /** Looks at a point on the canvas, or ahead. */
  look: (at: { x: number; y: number } | null) => void;
  /** Moves the model by this much. */
  pan: (x: number, y: number) => void;
  zoom: (factor: number) => void;
};

/** Where the face sits and how much shows, as shares of the visible body. */
const PORTRAIT = { height: 0.42, top: -0.02 };
const ZOOM = { min: 0.6, max: 4 };
const BLINK_MS = 180;
/**
 * Between poses, in ms. In between, the graphics card moves her, so it doesn't
 * show. Posing takes at most a third of the time: slow devices do it less.
 */
const POSE = { min: 1000 / 30, touch: 1000 / 20, max: 100, rest: 3 };
/** Steps a second of the hair and cloth, on phones and tablets: half the rig's own. */
const TOUCH_PHYSICS_FPS = 30;
/** Screens faster than 60 Hz are drawn to every other time. */
const MIN_FRAME_MS = 12;
/**
 * The textures are far finer than phones and tablets show them, and iPads are
 * short of memory. This many of their pixels for each the canvas is high looks
 * the same in a portrait.
 */
const TEXTURE_SCALE = 1.8;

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

/** The point of the model's meshes nearest to (x, y), in its own pixels. */
function nearestPoint(internal: CubismInternalModel, x: number, y: number) {
  const { coreModel } = internal;
  const point = { part: 0, at: 0 };
  let nearest = Infinity;
  for (let part = 0; part < coreModel.getDrawableCount(); part++) {
    if (
      !coreModel.getDrawableDynamicFlagIsVisible(part) ||
      coreModel.getDrawableOpacity(part) < 0.5
    )
      continue;
    const vertices = internal.getDrawableVertices(part);
    for (let at = 0; at < vertices.length; at += 2) {
      const away = Math.hypot(vertices[at] - x, vertices[at + 1] - y);
      if (away >= nearest) continue;
      nearest = away;
      Object.assign(point, { part, at });
    }
  }
  return point;
}

/** How far down the canvas's middle the drawing starts, in its pixels. */
function topOfDrawing(gl: WebGL2RenderingContext) {
  const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
  const column = new Uint8Array(height * 4);
  gl.readPixels(
    Math.floor(width / 2),
    0,
    1,
    height,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    column,
  );
  // From the bottom up, as WebGL has it.
  for (let row = height - 1; row >= 0; row--)
    if (column[row * 4 + 3] > 128) return height - 1 - row;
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
    /** Ends the change to the toggles at once. */
    finish() {
      Object.assign(amounts, targets);
    },
  };
}

/**
 * The engine's physics takes a copy of the parameters, from the one it sets to
 * the last, each time it sets one. It writes the copy back in the same place, so
 * it can have the parameters themselves.
 */
function speedUpPhysics(
  { physics, coreModel }: CubismInternalModel,
  touch: boolean,
) {
  if (!physics) return;
  const share = (values: Float32Array) =>
    Object.assign(values, {
      slice: (start?: number, end?: number) => values.subarray(start, end),
    });
  share(coreModel.getModel().parameters.values);
  const engine = physics as unknown as {
    _parameterCaches: Float32Array;
    _physicsRig: { fps: number };
  };
  engine._parameterCaches = share(
    new Float32Array(coreModel.getParameterCount()),
  );
  if (touch) engine._physicsRig.fps = TOUCH_PHYSICS_FPS;
}

/**
 * Draws the model on `canvas`, with nothing of the page needed, so a worker can
 * do it. The browser can take the canvas's graphics memory back, as iPads do
 * when short of it. The engine doesn't recover from that, so `onLost` is
 * called: what is left of the scene can only be destroyed.
 */
export async function createScene(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  options: SceneOptions,
  { signal, onProgress, onLost, onHead }: Callbacks,
): Promise<(Scene & { destroy: () => void }) | undefined> {
  const live2d = await import("untitled-pixi-live2d-engine/cubism");
  if (signal.aborted) return;

  let view: View = options;
  const fit = () => {
    canvas.width = Math.round(view.width * view.resolution);
    canvas.height = Math.round(view.height * view.resolution);
  };
  fit();
  const gl = canvas.getContext("webgl2", {
    // Costs four times the canvas's memory, and sharp screens don't need it.
    antialias: options.resolution < 2,
    depth: false,
  }) as WebGL2RenderingContext | null;
  if (!gl) throw new Error("The browser can't draw the model.");
  let request = 0;
  let paused = false;
  let ready = false;
  let lost = false;
  const lose = () => {
    lost = true;
    cancelAnimationFrame(request);
    if (ready) onLost?.();
  };
  canvas.addEventListener("webglcontextlost", lose);
  const discard = () => {
    cancelAnimationFrame(request);
    canvas.removeEventListener("webglcontextlost", lose);
    // Gives the memory back now rather than some time later.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };

  let model: Live2DModel<CubismInternalModel> | undefined;
  let renderer: ReturnType<typeof createRenderer>;
  try {
    const loaded = await loadModel(live2d, options.url, onProgress);
    model = loaded.model;
    renderer = createRenderer(gl, model.internalModel);
    await renderer.upload(
      loaded.textures,
      options.touch
        ? Math.ceil(options.height * options.resolution * TEXTURE_SCALE)
        : Infinity,
    );
    if (lost)
      throw new Error("The browser took the canvas's graphics memory back.");
  } catch (error) {
    model?.destroy();
    discard();
    throw error;
  }
  if (signal.aborted) {
    model.destroy();
    discard();
    return;
  }
  const { internalModel } = model;

  const { setToggles, hold, finish } = animate(
    internalModel,
    options.reducedMotion,
  );
  speedUpPhysics(internalModel, options.touch);
  // One update settles which parts are visible before they are measured.
  internalModel.update(16, performance.now());
  const body = visibleBounds(internalModel);
  // Held only now: the mark below the feet would stretch the bounds.
  hold(ALWAYS_ON);

  setToggles(options.start.toggles);
  finish();
  // Puts the hair and cloth at rest, or they would swing into place.
  internalModel.once("beforeModelUpdate", () =>
    internalModel.physics?.stabilization(internalModel.coreModel),
  );
  internalModel.update(16, performance.now());

  const middle = body.left + body.width / 2;

  let { framing } = options.start;
  let zoom = 1;
  let pan = { x: 0, y: 0 };
  let placement: Placement;
  const layout = () => {
    const { width, height } = view;
    const portrait = framing === "portrait";
    const base = portrait
      ? height / (body.height * PORTRAIT.height)
      : Math.min(height / body.height, width / body.width) * 0.94;
    const scale = base * zoom;
    const top = portrait
      ? -body.height * PORTRAIT.top * base
      : (height - body.height * base) / 2;
    placement = {
      scale,
      x: width / 2 + pan.x - middle * scale,
      // Zooming keeps the middle of the stage in place.
      y: height / 2 + pan.y + (top - height / 2) * zoom - body.top * scale,
    };
  };
  layout();
  // The first drawing starts from this pose.
  renderer.step(placement!, view);

  // The top of her hair is found in a drawing, as meshes reach past what shows.
  let crown: ReturnType<typeof nearestPoint> | undefined;
  if (onHead) {
    renderer.draw(placement!, view, 1);
    const top = topOfDrawing(gl);
    if (top !== undefined)
      crown = nearestPoint(
        internalModel,
        middle,
        (top / view.resolution - placement!.y) / placement!.scale,
      );
  }
  const pose = () => {
    renderer.step(placement, view);
    if (!onHead || !crown) return;
    const vertices = internalModel.getDrawableVertices(crown.part);
    onHead(
      placement.x + vertices[crown.at] * placement.scale,
      placement.y + vertices[crown.at + 1] * placement.scale,
    );
  };

  let resized = false;
  let drawnAt = -Infinity;
  let posedAt = -Infinity;
  const soonest = options.touch ? POSE.touch : POSE.min;
  let every = soonest;
  const frame = (now: number) => {
    request = requestAnimationFrame(frame);
    if (now - drawnAt < MIN_FRAME_MS) return;
    drawnAt = now;
    if (resized) fit();
    resized = false;
    const since = now - posedAt;
    if (since >= every) {
      // On the beat, unless it was missed altogether.
      posedAt = since < every * 2 ? posedAt + every : now;
      const start = performance.now();
      internalModel.update(Math.min(since, POSE.max), now);
      pose();
      const took = performance.now() - start;
      const wanted = Math.min(Math.max(took * POSE.rest, soonest), POSE.max);
      // Slowly, so one slow pose doesn't show.
      every += (wanted - every) * 0.1;
    }
    renderer.draw(placement, view, Math.min((now - posedAt) / every, 1));
  };
  const play = () => {
    cancelAnimationFrame(request);
    if (!paused && !lost) request = requestAnimationFrame(frame);
  };
  ready = true;
  play();

  const clamp = (value: number) => Math.max(-1, Math.min(1, value));
  return {
    setToggles,
    setFraming(next) {
      framing = next;
      zoom = 1;
      pan = { x: 0, y: 0 };
      layout();
    },
    setPaused(next) {
      paused = next;
      play();
    },
    resize(next) {
      view = next;
      // Sizing the canvas empties it, so that waits for the next drawing.
      resized = true;
      layout();
    },
    look(at) {
      const { focusController } = internalModel;
      if (!at) return focusController.focus(0, 0);
      const { x, y, scale } = placement;
      const headX = x + middle * scale;
      const headY = y + (body.top + body.height * 0.14) * scale;
      focusController.focus(
        clamp((at.x - headX) / (view.width / 2)),
        clamp((headY - at.y) / (view.height / 2)),
      );
    },
    pan(x, y) {
      pan = { x: pan.x + x, y: pan.y + y };
      layout();
    },
    zoom(factor) {
      zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, zoom * factor));
      layout();
    },
    destroy() {
      model.destroy();
      discard();
    },
  };
}
