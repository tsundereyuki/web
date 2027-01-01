import type { Ticker } from "pixi.js";
import type {
  CubismInternalModel,
  CubismModelSettings,
  Live2DModel,
} from "untitled-pixi-live2d-engine/cubism";
import { SCRAMBLED, scrambler } from "./scramble";

type Pixi = typeof import("pixi.js");
type Live2D = typeof import("untitled-pixi-live2d-engine/cubism");

async function download(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} responded ${response.status}`);
  return response;
}

async function unscrambled(url: string) {
  const response = await download(url + SCRAMBLED);
  const bytes = new Uint8Array(await response.arrayBuffer());
  return scrambler(url.slice(url.lastIndexOf("/") + 1))(bytes);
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
  context.result = (await unscrambled(url)).buffer;
};

/**
 * Loads the model at `url`, whose .moc3 and textures come scrambled. They are
 * handed over in memory: an object URL would list the real files in the
 * browser's tools again.
 */
export async function loadModel(
  pixi: Pixi,
  live2d: Live2D,
  url: string,
  ticker: Ticker,
) {
  const { middlewares } = live2d.Live2DLoader;
  if (!middlewares.includes(loadMoc)) middlewares.unshift(loadMoc);

  const json = await (await download(url)).json();
  const settings = new live2d.CubismModelSettings({ ...json, url });
  const files = settings.textures.map((file) => settings.resolveURL(file));
  // Left to the engine, these would be loaded by address.
  settings.textures = [];

  const textures = Promise.all(
    files.map(async (file) => {
      const image = new Blob([await unscrambled(file)], { type: "image/webp" });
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
    }) as Promise<Live2DModel<CubismInternalModel>>,
    textures,
  ]);
  model.textures = loaded;
  return model;
}
