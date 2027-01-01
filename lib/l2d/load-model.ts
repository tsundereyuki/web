import type { Renderer, Ticker } from "pixi.js";
import type {
  CubismInternalModel,
  CubismModelSettings,
  Live2DModel,
} from "untitled-pixi-live2d-engine/cubism";
import { openFiles } from "./files";

type Pixi = typeof import("pixi.js");
type Live2D = typeof import("untitled-pixi-live2d-engine/cubism");

const MASK_SIZE = 1024;
/** About two frames. */
const UPLOAD_GAP_MS = 32;
/** For its progress: streamed as it is, the .moc3 comes without its length. */
const MOC_BYTES = 26_004_992;

/** The .moc3 being downloaded, by the settings it is loaded for. */
export const mocs = new WeakMap<object, Promise<ArrayBuffer>>();

/**
 * The engine's own loader, but for the .moc3. It asks for the physics as binary
 * too, and that isn't scrambled, so the type alone doesn't tell them apart.
 */
export const loadMoc: Live2D["Live2DLoader"]["middlewares"][number] = async (
  context,
  next,
) => {
  const { settings, url: file } = context;
  if (!settings || file !== (settings as CubismModelSettings).moc)
    return next();
  context.result = await mocs.get(settings);
};

/**
 * Hands the textures to the graphics card one by one, with time for the page
 * in between: all in one frame, they freeze it. Their decoded copies, 16 MB
 * each, are freed along the way.
 */
export async function uploadTextures(
  renderer: Renderer,
  model: Live2DModel<CubismInternalModel>,
) {
  for (const { source } of model.textures) {
    renderer.texture.initSource(source);
    (source.resource as ImageBitmap).close();
    await new Promise((resolve) => setTimeout(resolve, UPLOAD_GAP_MS));
  }
}

/**
 * Loads the model at `url`, whose .moc3 and textures come scrambled. They are
 * handed over in memory: an object URL would list the real files in the
 * browser's tools again. `onProgress` gets the share downloaded, from 0 to 1.
 */
export async function loadModel(
  pixi: Pixi,
  live2d: Live2D,
  url: string,
  ticker: Ticker,
  onProgress?: (share: number) => void,
) {
  const { middlewares } = live2d.Live2DLoader;
  if (!middlewares.includes(loadMoc)) middlewares.unshift(loadMoc);

  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} responded ${response.status}`);
  const json = await response.json();
  const settings = new live2d.CubismModelSettings({ ...json, url });
  const absolute = (file: string) =>
    new URL(settings.resolveURL(file), location.href).href;
  const files = settings.textures.map((file) => absolute(file));
  // Left to the engine, these would be loaded by address.
  settings.textures = [];

  // Half for the .moc3, half for the textures: they take about as long.
  let bytes = 0;
  let images = 0;
  const report = () =>
    onProgress?.(
      Math.min(bytes / MOC_BYTES, 1) / 2 + images / files.length / 2,
    );
  report();

  const downloads = openFiles();
  const moc = downloads.bytes(absolute(settings.moc), (more) => {
    bytes += more;
    report();
  });
  mocs.set(settings, moc);
  const textures = Promise.all(
    files.map(async (file) => {
      const resource = await downloads.image(file);
      images++;
      report();
      const source = new pixi.ImageSource({
        resource,
        alphaMode: "premultiply-alpha-on-upload",
      });
      // Pixi would drop it while she's paused, but by then the image it would
      // need to upload it again is gone (uploadTextures).
      source.autoGarbageCollect = false;
      return new pixi.Texture({ source });
    }),
  );
  const [model, loaded] = await Promise.all([
    live2d.Live2DModel.from(settings, {
      autoFocus: false,
      autoHitTest: false,
      ticker,
      // On, every masked part (174 here) gets a render target switch of its own
      // each frame, which phones are slow at. Off, they share a few.
      useHighPrecisionMask: false,
    }) as Promise<Live2DModel<CubismInternalModel>>,
    textures,
    // Or its failure would only be noticed once the engine asks for it.
    moc,
  ]).finally(downloads.close);
  model.textures = loaded;
  // Each channel holds up to 3 by 3 masks, so a mask still gets more than the 256px
  // it would have had to itself.
  model.internalModel.renderer.setClippingMaskBufferSize(MASK_SIZE);
  return model;
}
