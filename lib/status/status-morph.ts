import { frameBays } from "../frame-outline";

/**
 * Moves the Discord profile and the song between Home and the corners they
 * sit in on every other page. The two places are separate copies of the same
 * widgets; each part marked data-morph starts where its twin was and glides to
 * its own spot, so they read as one widget travelling.
 */
const PART = "[data-morph]";
/** The outer border behind each corner: it grows out of the frame's corner. */
const EDGE = "[data-morph-edge]";
/** On <html> while the corner copy flies home: hides Home's own until it lands. */
const FLYING = "data-status-flying";
const TIMING = { duration: 560, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };

type Point = { x: number; y: number };

let left: { at: number; parts: Map<string, Point> } | null = null;

/** Centre of what a part shows: its children's box if it asks for that. */
function centre(part: HTMLElement): Point | null {
  const boxes = (
    part.dataset.morphFit === undefined
      ? [part]
      : [...part.querySelectorAll("[data-morph-fit-to]")]
  )
    .map((element) => element.getBoundingClientRect())
    .filter((box) => box.width && box.height);
  if (!boxes.length) return null;
  const x0 = Math.min(...boxes.map((box) => box.left));
  const x1 = Math.max(...boxes.map((box) => box.right));
  const y0 = Math.min(...boxes.map((box) => box.top));
  const y1 = Math.max(...boxes.map((box) => box.bottom));
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

const partsOf = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(PART),
];

function measure(root: HTMLElement) {
  const parts = new Map<string, Point>();
  for (const part of partsOf(root)) {
    const point = centre(part);
    if (point) parts.set(part.dataset.morph!, point);
  }
  return parts;
}

/** Home is going away: remember where its widgets were. */
export function leaveHome(root: HTMLElement) {
  if (document.documentElement.hasAttribute(FLYING)) return;
  left = { at: performance.now(), parts: measure(root) };
}

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Glides a part between two offsets from where it's laid out. */
function glide(part: HTMLElement, from: Point, to: Point) {
  const at = ({ x, y }: Point) => `translate(${x}px, ${y}px)`;
  return part.animate(
    { transform: [at(from), at(to)] },
    { ...TIMING, fill: "forwards" },
  );
}

const edgesOf = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(EDGE),
];
const edgeScale = (edge: HTMLElement) => {
  const { transform } = getComputedStyle(edge);
  return transform === "none" ? 1 : new DOMMatrixReadOnly(transform).a;
};
const growEdge = (edge: HTMLElement, from: number, to: number) => {
  const animation = edge.animate(
    { transform: [`scale(${from})`, `scale(${to})`] },
    { ...TIMING, fill: "forwards" },
  );
  frameBays.moved();
  return animation;
};

function stop(root: HTMLElement) {
  for (const animation of root.getAnimations({ subtree: true }))
    // Only these: CSS and Motion animations inside the widgets carry on.
    if (
      !(animation instanceof CSSAnimation) &&
      !(animation instanceof CSSTransition) &&
      animation.effect instanceof KeyframeEffect &&
      (animation.effect.target === root ||
        animation.effect.target?.matches(`${PART}, ${EDGE}`))
    )
      animation.cancel();
}

/** Brings the corner copy in: from Home's spot, or fading in on a first load. */
export function flyToCorner(root: HTMLElement, from?: Map<string, Point>) {
  const start =
    from ?? (left && performance.now() - left.at < 1000 ? left.parts : null);
  document.documentElement.removeAttribute(FLYING);
  // Called back on the way home: the border grows on from where it was.
  const grown = edgesOf(root).map((edge) => (from ? edgeScale(edge) : 0));
  stop(root);
  if (reduced()) return;
  const fade = { duration: 300, easing: "ease-out" };
  if (!start) {
    root.animate({ opacity: [0, 1] }, fade);
    return;
  }
  root.dataset.morphing = "";
  const running = partsOf(root).map((part) => {
    const target = centre(part);
    const origin = start.get(part.dataset.morph!);
    if (!target || !origin) return part.animate({ opacity: [0, 1] }, fade);
    const offset = { x: origin.x - target.x, y: origin.y - target.y };
    return glide(part, offset, { x: 0, y: 0 });
  });
  edgesOf(root).forEach((edge, index) =>
    running.push(growEdge(edge, grown[index], 1)),
  );
  void Promise.all(running.map((animation) => animation.finished)).then(
    () => {
      running.forEach((animation) => animation.cancel());
      delete root.dataset.morphing;
    },
    // Cancelled: another switch has taken over.
    () => {},
  );
}

/**
 * Sends the corner copy to Home's spot, then hands over to Home's own.
 * Returns a function that calls it off and says where the parts had got to.
 */
export function flyHome(root: HTMLElement, onLanded: () => void) {
  const html = document.documentElement;
  html.setAttribute(FLYING, "");
  let cancelled = false;
  const land = () => {
    if (cancelled) return;
    html.removeAttribute(FLYING);
    onLanded();
  };
  // A frame later, once the page has settled into its wrapper.
  const frame = requestAnimationFrame(() => {
    const home = document.querySelector<HTMLElement>("[data-home-status]");
    if (!home || reduced()) return land();
    // The page is sliding in: aim for where it will end up.
    const page = home.closest(".page-transition-content");
    const slide = page
      ? new DOMMatrixReadOnly(getComputedStyle(page).transform).m41
      : 0;
    const targets = measure(home);
    const current = measure(root);
    const grown = edgesOf(root).map(edgeScale);
    stop(root);
    root.dataset.morphing = "";
    const running = partsOf(root).map((part) => {
      const key = part.dataset.morph!;
      const base = centre(part);
      const now = current.get(key);
      const target = targets.get(key);
      if (!base || !now || !target)
        return part.animate(
          { opacity: [1, 0] },
          { duration: 200, fill: "forwards" },
        );
      return glide(
        part,
        { x: now.x - base.x, y: now.y - base.y },
        { x: target.x - slide - base.x, y: target.y - base.y },
      );
    });
    edgesOf(root).forEach((edge, index) =>
      running.push(growEdge(edge, grown[index], 0)),
    );
    Promise.all(running.map((animation) => animation.finished))
      .then(() => {
        if (cancelled) return;
        // Home's own shows underneath while this one fades off it.
        html.removeAttribute(FLYING);
        return root.animate(
          { opacity: [1, 0] },
          { duration: 160, fill: "forwards" },
        ).finished;
      })
      .then(land, () => {});
  });
  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
    html.removeAttribute(FLYING);
    return measure(root);
  };
}
