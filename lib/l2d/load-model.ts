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

/** Told of the .moc3's arriving bytes, by the settings it is loaded for. */
const mocProgress = new WeakMap<object, (bytes: number) => void>();

async function download(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} responded ${response.status}`);
  return response;
}

async function unscrambled(url: string, onBytes?: (bytes: number) => void) {
  const { body } = await download(url + SCRAMBLED);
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
  context.result = await (
    await unscrambled(url, mocProgress.get(settings))
  ).arrayBuffer();
};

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
  const report = () =>
    onProgress?.(
      Math.min(bytes / MOC_BYTES, 1) / 2 + images / files.length / 2,
    );
  report();
  mocProgress.set(settings, (more) => {
    bytes += more;
    report();
  });

  const textures = Promise.all(
    files.map(async (file) => {
      const image = await (await unscrambled(file)).blob();
      images++;
      report();
      return new pixi.Texture({
        source: new pixi.ImageSource({
          resource: await createImageBitmap(image),
          alphaMode: "premultiply-alpha-on-upload",
        }),
      });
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
  ]);
  model.textures = loaded;
  // Each channel holds up to 3 by 3 masks, so a mask still gets more than the 256px
  // it would have had to itself.
  model.internalModel.renderer.setClippingMaskBufferSize(MASK_SIZE);
  return model;
}
