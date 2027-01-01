import { CUBISM_CORE_URL } from "./model";
import type { Scene } from "./scene";
import type { SceneReply, SceneRequest } from "./stage";

const reply = (message: SceneReply) => postMessage(message);

/** Draws the model off the page, which then never waits for it. */
async function start({ canvas, options }: SceneRequest & { type: "start" }) {
  // Where the engine looks for the Cubism Core, which has to be there first.
  Object.assign(self, { window: self });
  (self as unknown as { importScripts: (url: string) => void }).importScripts(
    CUBISM_CORE_URL,
  );
  const [{ DOMAdapter, WebWorkerAdapter }, { createScene }] = await Promise.all(
    [import("pixi.js"), import("./scene")],
  );
  DOMAdapter.set(WebWorkerAdapter);
  const scene = await createScene(canvas, options, {
    // The page ends the worker instead.
    signal: new AbortController().signal,
    onProgress: (share) => reply({ type: "progress", share }),
    onLost: () => reply({ type: "lost" }),
    onHead: (x, y) => reply({ type: "head", x, y }),
  });
  reply({ type: "ready" });
  return scene!;
}

let scene: Promise<Scene> | undefined;
addEventListener("message", ({ data }: MessageEvent<SceneRequest>) => {
  if (data.type === "start") {
    scene = start(data);
    scene.catch((error) => reply({ type: "failed", error: String(error) }));
  } else
    void scene?.then(
      (ready) =>
        (ready[data.type] as (...args: unknown[]) => void)(...data.args),
      () => {},
    );
});
