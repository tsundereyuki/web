import type {
  CubismInternalModel,
  CubismModelSettings,
  Live2DModel,
} from "untitled-pixi-live2d-engine/cubism";
import { openFiles } from "./files";

type Live2D = typeof import("untitled-pixi-live2d-engine/cubism");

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
 * Loads the model at `url`, whose .moc3 and textures come scrambled. They are
 * handed over in memory: an object URL would list the real files in the
 * browser's tools again. Its textures come apart from it, for createRenderer(),
 * at most `textureSize` wide. `onProgress` gets the share downloaded, from 0 to 1.
 */
export async function loadModel(
  live2d: Live2D,
  url: string,
  textureSize: number,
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
      const image = await downloads.image(file, textureSize);
      images++;
      report();
      return image;
    }),
  );
  const [model, loaded] = await Promise.all([
    live2d.Live2DModel.from(settings, {
      autoFocus: false,
      autoHitTest: false,
      autoUpdate: false,
    }) as Promise<Live2DModel<CubismInternalModel>>,
    textures,
    // Or its failure would only be noticed once the engine asks for it.
    moc,
  ]).finally(downloads.close);
  return { model, textures: loaded };
}
