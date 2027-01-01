import type { CubismInternalModel } from "untitled-pixi-live2d-engine/cubism";

/** A box in the model's own pixels, as getDrawableVertices() gives them. */
export type Box = { left: number; top: number; right: number; bottom: number };

/** Below this, nothing of a part reaches the screen. */
const OPACITY = 1 / 512;

/**
 * Leaves out the parts that can't be seen, which the engine draws regardless:
 * the ones faded out (most outfit options) and the ones outside `view`. Masks
 * are only drawn for the parts that are left.
 */
export function skipUnseen(internal: CubismInternalModel, view: () => Box) {
  const { coreModel, pixelsPerUnit, originalWidth, originalHeight } = internal;
  const count = coreModel.getDrawableCount();
  const maskCounts = coreModel.getDrawableMaskCounts();
  const masks = coreModel.getDrawableMasks();
  const shown = new Uint8Array(count);
  const masking = new Uint8Array(count);

  const isVisible = coreModel.getDrawableDynamicFlagIsVisible.bind(coreModel);
  const update = coreModel.update.bind(coreModel);

  coreModel.update = () => {
    update();
    const box = view();
    // The core's own units, with y pointing up.
    const left = (box.left - originalWidth / 2) / pixelsPerUnit;
    const right = (box.right - originalWidth / 2) / pixelsPerUnit;
    const top = (originalHeight / 2 - box.top) / pixelsPerUnit;
    const bottom = (originalHeight / 2 - box.bottom) / pixelsPerUnit;

    masking.fill(0);
    for (let index = 0; index < count; index++) {
      shown[index] = 0;
      if (!isVisible(index) || coreModel.getDrawableOpacity(index) < OPACITY)
        continue;
      let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
      const vertices = coreModel.getDrawableVertices(index);
      for (let i = 0; i < vertices.length; i += 2) {
        const x = vertices[i];
        const y = vertices[i + 1];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      if (maxX < left || minX > right || maxY < bottom || minY > top) continue;
      shown[index] = 1;
      for (let i = 0; i < maskCounts[index]; i++) masking[masks[index][i]] = 1;
    }
  };
  coreModel.getDrawableDynamicFlagIsVisible = (index) => shown[index] === 1;
  // The engine only asks this of masks, to decide whether to draw them.
  coreModel.getDrawableDynamicFlagVertexPositionsDidChange = (index) =>
    masking[index] === 1;
}
