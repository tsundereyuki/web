"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type Ref,
  type RefObject,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  usePresence,
  useReducedMotion,
  type MotionStyle,
  type MotionValue,
} from "motion/react";
import {
  drop,
  onHead,
  tower,
  type Box,
  type Stack,
} from "@/lib/chibi/chibi-stack";
import {
  along,
  perchSpot,
  surfacesIn,
  type Perch,
} from "@/lib/chibi/chibi-perch";
import { spotifyStream } from "@/lib/status/status-stream";
import { normalizeSpotify } from "@/lib/lyrics/spotify";
import { randomCast, sekaiUnits, type Chibi } from "@/lib/chibi/sekai-units";
import styles from "./unit-chibis.module.css";

// The cast for the playing song, cached per snapshot and dressed once per
// song, so pausing or changing page doesn't change anyone's clothes.
type Stage = {
  /** Those on the frame's edge, unit by unit. */
  units: Chibi[][];
  /** The unit on the navbar, when there are several. */
  onNavbar: Chibi[];
};
const NOBODY: Stage = { units: [], onNavbar: [] };
let lastData: unknown;
let lastSong = "";
let songCast = NOBODY;
let cast = NOBODY;
/** One of several units, a random one each visit, goes on the navbar. */
function setStage(units: Chibi[][]): Stage {
  if (!units.length) return NOBODY;
  if (units.length === 1) return { units, onNavbar: [] };
  const chosen = Math.floor(Math.random() * units.length);
  return {
    units: units.filter((_, index) => index !== chosen),
    onNavbar: units[chosen],
  };
}
function currentCast(): Stage {
  const { data } = spotifyStream.getSnapshot();
  if (data !== lastData) {
    lastData = data;
    const { isPlaying, title, artist } = normalizeSpotify(data);
    const song = `${title}\u0000${artist}`;
    if (isPlaying && song !== lastSong) {
      lastSong = song;
      songCast = setStage(sekaiUnits(artist).map((unit) => randomCast(unit)));
    }
    cast = isPlaying ? songCast : NOBODY;
  }
  return cast;
}
const nobody = () => NOBODY;

// Several units don't fit side by side on phones held upright, so they stand
// in towers there. Elsewhere a long row stands closer together
// (--chibi-row in the CSS); nobody shrinks to make room.
const NARROW = "(max-width: 743px) and (min-height: 480px)";
/** The most that fit side by side on those. */
const FEW = 4;
/** Who stands together on the floor: units, or halves of a big one. */
function groupsOf(units: Chibi[][], narrow: boolean): Chibi[][] {
  const [unit] = units;
  if (!narrow || units.length !== 1 || unit.length <= FEW) return units;
  const half = Math.ceil(unit.length / 2);
  return [unit.slice(0, half), unit.slice(half)];
}
const subscribeNarrow = (listener: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
const isNarrow = () => window.matchMedia(NARROW).matches;

/** Each unit's members standing on one another, the first at the bottom. */
function unitTowers(units: Chibi[][]): Stack {
  return Object.fromEntries(
    units.flatMap((unit) =>
      unit.slice(1).map(({ src }, i) => [src, unit[i].src]),
    ),
  );
}
const FLAT: Stack = {};
type Perches = Readonly<Record<string, Perch>>;
const navbarPerches = (unit: Chibi[]): Perches =>
  Object.fromEntries(unit.map(({ src }) => [src, { on: "navbar" }]));

/** A chibi on screen: its box, and how far that is from its own place. */
type Standing = {
  chibi: Chibi;
  element: HTMLElement;
  x: MotionValue<number>;
  y: MotionValue<number>;
  /** Set once it's been put in its place. */
  placed?: boolean;
};
type Cast = Map<string, Standing>;

/** How tall they are up to the top of the head, in their files. */
const HEAD = 278;

/** A chibi's own place on the floor, within the layer. */
function homeOf({ element, chibi }: Standing): Box {
  const side = element.offsetParent as HTMLElement | null;
  return {
    x: (side?.offsetLeft ?? 0) + element.offsetLeft,
    y: (side?.offsetTop ?? 0) + element.offsetTop,
    width: element.offsetWidth,
    height: element.offsetHeight,
    feet: chibi.feet,
    hat: Math.max(0, 1 - HEAD / chibi.height),
  };
}
/** Where it is right now. */
function boxOf(chibi: Standing): Box {
  const home = homeOf(chibi);
  return { ...home, x: home.x + chibi.x.get(), y: home.y + chibi.y.get() };
}

/**
 * While a Project SEKAI unit's song plays, its members stand on the frame's
 * bottom edge, half on each side of the navbar's notch. Picked up and let go,
 * they stand on whatever they were dropped on: another one's head, the Live2D
 * character's, the frame's edge, the navbar or something clickable
 * (chibi-perch.ts). Dropped in the
 * open, they spring back to their place. A song across units brings all of
 * them: one in a row on the navbar, and the others on the edge, each stacked
 * in a tower where the screen is narrow. They sit in a layer above the page,
 * to be in reach.
 */
export default function UnitChibis() {
  const frame = useRef<HTMLDivElement>(null);
  const standing = useRef<Cast>(new Map());
  const reducedMotion = useReducedMotion();
  const stage = useSyncExternalStore(
    spotifyStream.subscribe,
    currentCast,
    nobody,
  );
  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow, () => false);
  const { units, onNavbar } = stage;
  const groups = groupsOf(units, narrow);
  const towers = narrow && groups.length > 1;
  // Another song's cast starts out at their own places.
  const [placed, setPlaced] = useState<{
    stage: Stage;
    towers: boolean;
    /** Where everyone stands to begin with. */
    rest: Stack;
    stack: Stack;
    perches: Perches;
  }>({ stage: NOBODY, towers: false, rest: FLAT, stack: FLAT, perches: {} });
  if (placed.stage !== stage || placed.towers !== towers) {
    const rest = towers ? unitTowers(groups) : FLAT;
    const perches = navbarPerches(onNavbar);
    setPlaced({ stage, towers, rest, stack: rest, perches });
  }
  const { rest, stack, perches } = placed;
  const [held, setHeld] = useState("");
  // The same, for the loop below to read without starting over.
  const holding = useRef("");
  // Let go, but not yet in the state: until then the loop would send it back
  // to where it was picked up.
  const released = useRef(false);

  // Sends everyone to where they belong after each drop, then keeps those
  // standing on the page there while it scrolls, resizes or moves about.
  useEffect(() => {
    const layer = frame.current;
    if (!layer) return;
    if (released.current) {
      released.current = false;
      holding.current = "";
    }
    const aims = new Map<string, { x: number; y: number }>();
    const spring = reducedMotion
      ? { duration: 0 }
      : ({ type: "spring", stiffness: 320, damping: 26 } as const);

    const settle = () => {
      const cast = standing.current;
      const inHand = holding.current ? tower(stack, holding.current) : [];
      for (const id of cast.keys()) {
        if (stack[id] && cast.has(stack[id])) continue;
        let below: Box | null = null;
        for (const each of tower(stack, id)) {
          const chibi = cast.get(each);
          if (!chibi || inHand.includes(each)) break;
          const home = homeOf(chibi);
          let spot: Box | null = home;
          if (below) spot = { ...home, ...onHead(below, home) };
          else if (perches[each]) {
            spot = perchSpot(layer, perches[each], home);
            if (!spot) {
              // What it stood on is gone: home it goes.
              setPlaced((current) => {
                const left = { ...current.perches };
                delete left[each];
                const { rest } = current;
                return {
                  ...current,
                  perches: left,
                  // Nothing in reach: back to its unit's tower, if any.
                  stack: rest[each]
                    ? drop(current.stack, each, { [each]: home }, [], rest)
                        .stack
                    : current.stack,
                };
              });
              return;
            }
          }
          below = spot;
          const aim = { x: spot.x - home.x, y: spot.y - home.y };
          const last = aims.get(each);
          // When the window resizes, Motion stops the springs and moves
          // everyone by itself, to keep them within the frame.
          const strayed = (["x", "y"] as const).some(
            (axis) =>
              !chibi[axis].isAnimating() &&
              Math.abs(chibi[axis].get() - aim[axis]) >= 0.5,
          );
          if (
            last &&
            !strayed &&
            Math.abs(last.x - aim.x) < 0.5 &&
            Math.abs(last.y - aim.y) < 0.5
          )
            continue;
          aims.set(each, aim);
          const moving = chibi.placed && !last;
          chibi.placed = true;
          for (const axis of ["x", "y"] as const) {
            // New on stage, or standing there already: go along with the place.
            if (!moving && !chibi[axis].isAnimating())
              chibi[axis].jump(aim[axis]);
            else animate(chibi[axis], aim[axis], spring);
          }
        }
      }
    };

    settle();
    if (!Object.keys(perches).length) {
      // A frame later, once Motion has moved them (see `strayed`).
      let request = 0;
      const resize = () => {
        cancelAnimationFrame(request);
        request = requestAnimationFrame(settle);
      };
      window.addEventListener("resize", resize);
      return () => {
        cancelAnimationFrame(request);
        window.removeEventListener("resize", resize);
      };
    }
    let request = requestAnimationFrame(function follow() {
      settle();
      request = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(request);
  }, [stack, perches, reducedMotion]);

  /** Whoever stands on the dragged chibi goes where it goes. */
  const carry = (id: string) => {
    const cast = standing.current;
    let below: Box | null = null;
    for (const each of tower(stack, id)) {
      const chibi = cast.get(each);
      if (!chibi) return;
      if (below) {
        const home = homeOf(chibi);
        const spot = onHead(below, home);
        chibi.x.jump(spot.x - home.x);
        chibi.y.jump(spot.y - home.y);
      }
      below = boxOf(chibi);
    }
  };
  // Where the pointer took hold, from the chibi's top left corner.
  const grip = useRef({ x: 0, y: 0 });
  const press = (id: string, event: PointerEvent) => {
    const chibi = standing.current.get(id);
    if (!chibi) return;
    const { x, y } = chibi.element.getBoundingClientRect();
    grip.current = { x: event.clientX - x, y: event.clientY - y };
  };
  const hold = (id: string) => {
    released.current = false;
    holding.current = id;
    setHeld(id);
  };
  const letGo = (id: string, event: Event) => {
    setHeld("");
    const layer = frame.current;
    const boxes = Object.fromEntries(
      [...standing.current].map(([each, chibi]) => [each, boxOf(chibi)]),
    );
    const box = boxes[id];
    if (!layer || !box) {
      holding.current = "";
      return;
    }
    released.current = true;
    // From where the pointer let go: after a quick flick, what's drawn is
    // still a little behind it.
    if (event instanceof PointerEvent && event.type === "pointerup") {
      const within = (value: number, most: number) =>
        Math.min(most, Math.max(0, value));
      const origin = layer.getBoundingClientRect();
      const x = event.clientX - origin.x - grip.current.x;
      const y = event.clientY - origin.y - grip.current.y;
      box.x = within(x, layer.offsetWidth - box.width);
      box.y = within(y, layer.offsetHeight - box.height);
    }
    const centre = box.x + box.width / 2;
    const surfaces = surfacesIn(layer, centre);
    const landed = drop(
      stack,
      id,
      boxes,
      surfaces.map((surface) => surface.box),
      rest,
    );
    const next = { ...perches };
    delete next[id];
    if (landed.surface !== null) {
      const surface = surfaces[landed.surface];
      next[id] = { on: surface.on, at: along(surface.box, centre) };
    } else if (!landed.stack[id] && onNavbar.some(({ src }) => src === id))
      next[id] = { on: "navbar" };
    setPlaced({ ...placed, stack: landed.stack, perches: next });
  };

  // Higher up is in front, so feet show over hair; a held tower is over all.
  const onFloor = groups.flat();
  const members = [...onFloor, ...onNavbar];
  const levels: Record<string, number> = {};
  for (const { src } of members)
    if (!stack[src]) tower(stack, src).forEach((id, i) => (levels[id] = i));
  if (held)
    for (const id of tower(stack, held))
      levels[id] = (levels[id] ?? 0) + members.length;

  // Towers keep each unit on one side; in a row, both sides hold as many.
  const middle = towers
    ? groups.slice(0, Math.ceil(groups.length / 2)).flat().length
    : Math.ceil(onFloor.length / 2);
  const side = (name: string, row: Chibi[]) => (
    <div
      className={styles.chibis}
      data-side={name}
      style={
        {
          "--chibi-row": row.filter(({ src }) => !rest[src]).length || 1,
        } as CSSProperties
      }
    >
      <AnimatePresence mode="popLayout">
        {row.map((chibi, index) => (
          <Member
            key={chibi.src}
            chibi={chibi}
            delay={index * (onNavbar.length ? 0.04 : 0.08)}
            stacked={Boolean(rest[chibi.src])}
            level={levels[chibi.src] ?? 0}
            frame={frame}
            standing={standing}
            onPress={press}
            onHold={hold}
            onCarry={carry}
            onLetGo={letGo}
          />
        ))}
      </AnimatePresence>
    </div>
  );
  return (
    <div
      ref={frame}
      className={styles.chibiLayer}
      data-snow-ignore
      aria-hidden="true"
    >
      {side("left", onFloor.slice(0, middle))}
      {side("navbar", onNavbar)}
      {side("right", onFloor.slice(middle))}
    </div>
  );
}

/** How long a leaving chibi has to duck down (.chibi img's transition). */
const LEAVE_MS = 450;

/**
 * Hops up from behind the frame's edge once loaded, and ducks back down. The
 * box is what's dragged; the picture inside it hops, in CSS, so neither moves
 * the other.
 */
function Member({
  chibi,
  delay,
  level,
  stacked,
  frame,
  standing,
  onPress,
  onHold,
  onCarry,
  onLetGo,
  ref,
}: {
  chibi: Chibi;
  delay: number;
  /** Its height in the tower, for what's drawn in front. */
  level: number;
  /** Starts out in a tower, so it takes no room in the row. */
  stacked: boolean;
  frame: RefObject<HTMLDivElement | null>;
  /** Where it reports being on screen. */
  standing: RefObject<Cast>;
  onPress: (id: string, event: PointerEvent) => void;
  onHold: (id: string) => void;
  onCarry: (id: string) => void;
  onLetGo: (id: string, event: Event) => void;
  /** From AnimatePresence, to take a leaving chibi out of the row. */
  ref?: Ref<HTMLDivElement>;
}) {
  const [loaded, setLoaded] = useState(false);
  const [present, remove] = usePresence();
  const id = chibi.src;
  const box = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  useEffect(() => {
    const cast = standing.current;
    if (!present || !box.current) return;
    cast.set(id, { chibi, element: box.current, x, y });
    return () => {
      cast.delete(id);
    };
  }, [standing, present, chibi, id, x, y]);
  useEffect(() => {
    if (present) return;
    const timer = window.setTimeout(remove, LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [present, remove]);
  return (
    <motion.div
      ref={(element) => {
        box.current = element;
        if (typeof ref === "function") ref(element);
        else if (ref) ref.current = element;
      }}
      className={styles.chibi}
      data-stacked={stacked || undefined}
      onPointerDown={(event) => onPress(id, event.nativeEvent)}
      style={
        {
          x,
          y,
          zIndex: level,
          "--chibi-width": chibi.width,
          "--chibi-height": chibi.height,
          "--chibi-feet": chibi.feet,
          "--chibi-delay": `${delay}s`,
        } as MotionStyle
      }
      drag
      dragConstraints={frame}
      dragElastic={0.1}
      dragMomentum={false}
      onDragStart={() => onHold(id)}
      onDrag={() => onCarry(id)}
      onDragEnd={(event) => onLetGo(id, event)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- already WebP, at its size */}
      <img
        src={chibi.src}
        width={chibi.width}
        height={chibi.height}
        alt=""
        decoding="async"
        fetchPriority="low"
        draggable={false}
        data-here={(loaded && present) || undefined}
        onLoad={() => setLoaded(true)}
      />
    </motion.div>
  );
}
