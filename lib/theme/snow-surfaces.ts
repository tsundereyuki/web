/**
 * Finds what snow can lie on in the page (effects/snow-canvas.tsx): anything
 * that looks solid, so buttons, cards and pictures, but not text or icons.
 */

export type Surface = {
  element: Element;
  radius: number;
  /** The ancestors that cut the element off where it leaves them. */
  clips: Element[];
};

const MIN_WIDTH = 28;
const MIN_HEIGHT = 18;
/** Fainter than this, a fill or outline doesn't read as a surface. */
const MIN_ALPHA = 0.035;
/** The frame's own layers, and what floats in front of the snow. */
const IGNORED =
  "[data-main-frame], [data-snow-ledge], [data-snow-ignore], [role='dialog'], svg, script, style";

/** The opacity of a computed colour, in any of the forms browsers give. */
export function alphaOf(color: string) {
  if (color === "transparent") return 0;
  const alpha =
    /\/\s*([\d.e-]+)(%?)\s*\)$/.exec(color) ??
    /^rgba\(.*,\s*([\d.e-]+)(%?)\s*\)$/.exec(color);
  return alpha ? parseFloat(alpha[1]) / (alpha[2] ? 100 : 1) : 1;
}

function isSolid(element: Element, style: CSSStyleDeclaration) {
  if (element instanceof HTMLImageElement) return true;
  if (style.backgroundClip === "text") return false;
  if (style.backgroundImage !== "none") return true;
  if (alphaOf(style.backgroundColor) >= MIN_ALPHA) return true;
  // An outline all the way round; a line on one side is only a divider.
  return (["Top", "Right", "Bottom", "Left"] as const).every(
    (side) =>
      parseFloat(style[`border${side}Width`]) > 0 &&
      style[`border${side}Style`] !== "none" &&
      alphaOf(style[`border${side}Color`]) >= MIN_ALPHA,
  );
}

/** Whether something else, like an open menu, is in front of its top edge. */
function isCovered(element: Element, box: DOMRect) {
  return [0.25, 0.5, 0.75].every((at) => {
    const hit = document.elementFromPoint(
      box.left + box.width * at,
      box.top + Math.min(4, box.height / 2),
    );
    return hit && !element.contains(hit) && !hit.contains(element);
  });
}

/** Every surface whose top edge is within `frame` now. */
export function findSurfaces(frame: DOMRect): Surface[] {
  const found: Surface[] = [];
  // outerTop is the top of the closest surface around, so a card's own fill or
  // cover picture, flush with its top, doesn't get snow of its own.
  const visit = (parent: Element, clips: Element[], outerTop: number) => {
    for (const element of parent.children) {
      if (element.matches(IGNORED)) continue;
      const box = element.getBoundingClientRect();
      const large = box.width >= MIN_WIDTH && box.height >= MIN_HEIGHT;
      // Nothing inside can be a surface either.
      if (!large && !element.childElementCount) continue;
      const style = getComputedStyle(element);
      if (style.display === "none" || style.opacity === "0") continue;
      let top = outerTop;
      if (
        large &&
        box.width < frame.width * 0.98 &&
        box.top > frame.top + 8 &&
        box.top < frame.bottom &&
        box.right > frame.left &&
        box.left < frame.right &&
        style.visibility === "visible" &&
        style.display !== "inline" &&
        Math.abs(box.top - outerTop) > 4 &&
        isSolid(element, style) &&
        !isCovered(element, box)
      ) {
        top = box.top;
        const radius = style.borderTopLeftRadius;
        found.push({
          element,
          radius:
            (parseFloat(radius) || 0) *
            (radius.includes("%") ? box.width / 100 : 1),
          clips,
        });
      }
      if (element.childElementCount)
        visit(
          element,
          style.overflowY === "visible" ? clips : [...clips, element],
          top,
        );
    }
  };
  visit(document.body, [], -Infinity);
  return found;
}
