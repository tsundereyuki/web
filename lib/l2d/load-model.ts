import type { Ticker } from "pixi.js";
import type {
  CubismInternalModel,
  CubismModelSettings,
  Live2DModel,
} from "untitled-pixi-live2d-engine/cubism";
import { SCRAMBLED, scrambler } from "./scramble";

type Pixi = typeof import("pixi.js");
type Live2D = typeof import("untitled-pixi-live2d-engine/cubism");

const MASK_SIZE = 1024;
/** For its progress: streamed as it is, the .moc3 comes without its length. */
const MOC_BYTES = 26_004_992;

/** How to download the .moc3, by the settings it is loaded for. */
const mocDownloads = new WeakMap<
  object,
  { signal: AbortSignal; onBytes: (bytes: number) => void }
>();

async function download(url: string, signal?: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${url} responded ${response.status}`);
  return response;
}

async function unscrambled(
  url: string,
  signal?: AbortSignal,
  onBytes?: (bytes: number) => void,
) {
  const { body } = await download(url + SCRAMBLED, signal);
  const unscramble = scrambler(url.slice(url.lastIndexOf("/") + 1));
  // As it arrives: all 26 MB of the .moc3 at once would freeze the page.
  const plain = body!.pipeThrough(
    new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(chunk, out) {
        onBytes?.(chunk.length);
        out.enqueue(unscramble(chunk));
      },
    }),
  );
  return new Response(plain);
}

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
  const url = settings.resolveURL(file);
  const { signal, onBytes } = mocDownloads.get(settings) ?? {};
  context.result = await (
    await unscrambled(url, signal, onBytes)
  ).arrayBuffer();
};

/**
 * Frees the decoded textures, 16 MB each, once the graphics card has its copy:
 * after the first drawn frame.
 */
export function freeImages(model: Live2DModel<CubismInternalModel>) {
  for (const { source } of model.textures)
    if (source.resource instanceof ImageBitmap) source.resource.close();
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

  const json = await (await download(url)).json();
  const settings = new live2d.CubismModelSettings({ ...json, url });
  const files = settings.textures.map((file) => settings.resolveURL(file));
  // Left to the engine, these would be loaded by address.
  settings.textures = [];

  // Half for the .moc3, half for the textures: they take about as long.
  let bytes = 0;
  let images = 0;
  // When one file fails, the rest stop too, or they'd run on beside the retry.
  const attempt = new AbortController();
  const { signal } = attempt;
  const report = () => {
    if (!signal.aborted)
      onProgress?.(
        Math.min(bytes / MOC_BYTES, 1) / 2 + images / files.length / 2,
      );
  };
  report();
  mocDownloads.set(settings, {
    signal,
    onBytes(more) {
      bytes += more;
      report();
    },
  });

  const textures = Promise.all(
    files.map(async (file) => {
      const image = await (await unscrambled(file, signal)).blob();
      images++;
      report();
      const source = new pixi.ImageSource({
        resource: await createImageBitmap(image),
        alphaMode: "premultiply-alpha-on-upload",
      });
      // Pixi would drop it while she's paused, but by then the image it would
      // need to upload it again is gone (freeImages).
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
  ]).catch((error) => {
    attempt.abort();
    throw error;
  });
  model.textures = loaded;
  // Each channel holds up to 3 by 3 masks, so a mask still gets more than the 256px
  // it would have had to itself.
  model.internalModel.renderer.setClippingMaskBufferSize(MASK_SIZE);
  return model;
}
