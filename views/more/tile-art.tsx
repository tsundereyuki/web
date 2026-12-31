import { BrandLastfmIcon } from "@curet/icons";
import type { ReactNode } from "react";
import { DiscordLogo } from "@/components/logos/discord";
import { GithubLogo } from "@/components/logos/github";
import { InstagramLogo } from "@/components/logos/instagram";

/*
 * The small isometric objects on the More tiles, drawn as plain SVG. World
 * axes: x runs down to the right, y down to the left, z straight up. The
 * parts marked LIFT rise a little while the tile (a `group`) is hovered.
 */
const COS = 0.866;
// Rounded, so the server and the browser write the same numbers.
const n = (value: number) => Math.round(value * 100) / 100;
const project = (x: number, y: number, z: number) =>
  [n((x - y) * COS), n((x + y) * 0.5 - z)] as const;
const points = (...corners: [number, number, number][]) =>
  corners.map((corner) => project(...corner).join(",")).join(" ");

const LIFT =
  "transition-transform duration-300 ease-out group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5 motion-reduce:transition-none";

type Faces = { top: string; left: string; right: string };

/** A solid block with its lower corner at (x, y, z). */
function Block({
  at: [x, y, z],
  size: [w, d, h],
  faces,
}: {
  at: [number, number, number];
  size: [number, number, number];
  faces: Faces;
}) {
  const [X, Y, Z] = [x + w, y + d, z + h];
  return (
    <g strokeLinejoin="round" strokeWidth={0.5}>
      <polygon
        points={points([x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z])}
        fill={faces.left}
        stroke={faces.left}
      />
      <polygon
        points={points([X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z])}
        fill={faces.right}
        stroke={faces.right}
      />
      <polygon
        points={points([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z])}
        fill={faces.top}
        stroke={faces.top}
      />
    </g>
  );
}

/** Lays flat artwork onto a horizontal surface, its origin at (x, y, z). */
function Flat({
  at,
  children,
}: {
  at: [number, number, number];
  children: ReactNode;
}) {
  return (
    <g transform={`matrix(${COS} 0.5 ${-COS} 0.5 ${project(...at).join(" ")})`}>
      {children}
    </g>
  );
}

/** A circle on the floor, seen in this projection. */
const ellipse = (radius: number) => ({
  rx: n(radius * 1.2247),
  ry: n(radius * 0.7071),
});

function Cylinder({
  z,
  radius,
  height,
  side,
  top,
}: {
  z: number;
  radius: number;
  height: number;
  side: string;
  top: string;
}) {
  const { rx, ry } = ellipse(radius);
  return (
    <>
      <path
        d={`M${-rx} ${-z - height}V${-z}A${rx} ${ry} 0 0 0 ${rx} ${-z}V${-z - height}Z`}
        fill={side}
      />
      <ellipse cy={-z - height} rx={rx} ry={ry} fill={top} />
    </>
  );
}

/** Icing over the rim of a tier: its lower edge runs down in soft drips. */
function Icing({
  z,
  radius,
  fill,
}: {
  z: number;
  radius: number;
  fill: string;
}) {
  const { rx, ry } = ellipse(radius);
  const edge = Array.from({ length: 49 }, (_, index) => {
    const angle = (index / 48) * Math.PI;
    const drip = 3.5 + 3 * Math.sin(angle * 11) + 1.5 * Math.sin(angle * 5);
    return `L${n(rx * Math.cos(angle))} ${n(ry * Math.sin(angle) - z + drip)}`;
  }).join("");
  return (
    <path
      d={`M${rx} ${-z}${edge}L${-rx} ${-z}A${rx} ${ry} 0 0 1 ${rx} ${-z}Z`}
      fill={fill}
    />
  );
}

function Candle({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-1.6} y={-15} width={3.2} height={15} rx={1.2} fill={fill} />
      <circle cy={-19} r={6} fill="#ffd27a" opacity={0.22} />
      <path
        d="M0-24c2.6 3 3 4.6 3 5.800a3 3 0 0 1-6 0c0-1.2.4-2.8 3-5.800Z"
        fill="#ffcf70"
      />
      <path
        d="M0-20.500c1.2 1.4 1.4 2.1 1.4 2.700a1.4 1.4 0 0 1-2.8 0c0-.6.2-1.3 1.4-2.700Z"
        fill="#fff6dc"
      />
    </g>
  );
}

function Art({ viewBox, children }: { viewBox: string; children: ReactNode }) {
  return (
    <svg
      viewBox={viewBox}
      aria-hidden="true"
      focusable="false"
      className="size-full overflow-visible"
    >
      {children}
    </svg>
  );
}

const Shadow = ({ y, rx, ry }: { y: number; rx: number; ry: number }) => (
  <ellipse
    cy={y}
    rx={rx}
    ry={ry}
    fill="#000"
    opacity={0.38}
    style={{ filter: "blur(5px)" }}
  />
);

const BURST = [
  { x: -36, y: -46, size: 15, fill: "#ffd27a" },
  { x: 37, y: -58, size: 12, fill: "#a9b8f5" },
  { x: 38, y: -18, size: 8, fill: "#a5dcc4" },
];

/** New Year: a firework rocket, with a few bursts around it. */
export function RocketArt() {
  return (
    <Art viewBox="-64 -86 128 120">
      <Shadow y={14} rx={40} ry={18} />
      {BURST.map(({ x, y, size, fill }) => (
        <g
          key={fill}
          transform={`translate(${x} ${y})`}
          stroke={fill}
          strokeWidth={2.4}
          strokeLinecap="round"
        >
          {Array.from({ length: 8 }, (_, ray) => {
            const angle = (ray / 8) * Math.PI * 2;
            const [dx, dy] = [Math.cos(angle) * size, Math.sin(angle) * size];
            return (
              <line
                key={ray}
                x1={n(dx * 0.45)}
                y1={n(dy * 0.45)}
                x2={n(dx)}
                y2={n(dy)}
              />
            );
          })}
        </g>
      ))}
      <g className={LIFT}>
        <rect x={-2} y={-14} width={4} height={30} rx={1.5} fill="#a5835f" />
        <Cylinder z={2} radius={14} height={42} side="#c25f8d" top="#f7a8cb" />
        <Cylinder
          z={14}
          radius={14.2}
          height={8}
          side="#fbe9f1"
          top="#fbe9f1"
        />
        <Cylinder z={22} radius={14} height={22} side="#d673a0" top="#f7a8cb" />
        <path
          d="M-21-44L0-80L21-44A21 12 0 0 1-21-44Z"
          fill="#ffd27a"
          stroke="#ffd27a"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <path d="M0-80L21-44A21 12 0 0 1 4-32.200Z" fill="#dba44c" />
      </g>
    </Art>
  );
}

/** Birthday: a two-tier cake with three lit candles. */
export function CakeArt() {
  return (
    <Art viewBox="-64 -82 128 120">
      <Shadow y={8} rx={58} ry={30} />
      <Cylinder z={0} radius={45} height={3} side="#5d5966" top="#8b8696" />
      <Cylinder z={3} radius={35} height={24} side="#b9658a" top="#fbe9f1" />
      <Icing z={27} radius={35} fill="#fbe9f1" />
      <g className={LIFT}>
        <Cylinder z={28} radius={22} height={19} side="#d683a8" top="#fff7fa" />
        <Icing z={47} radius={22} fill="#fff7fa" />
        <Candle x={-11} y={-49} fill="#a9b8f5" />
        <Candle x={11} y={-49} fill="#a5dcc4" />
        <Candle x={0} y={-42} fill="#f27db3" />
      </g>
    </Art>
  );
}

/** Ask: a question slipping into a box. */
export function AskArt() {
  const box: Faces = { top: "#4b4855", left: "#34323c", right: "#27252d" };
  return (
    <Art viewBox="-64 -62 128 120">
      <Shadow y={38} rx={56} ry={26} />
      <Block at={[0, 0, 0]} size={[62, 62, 30]} faces={box} />
      {/* The slot, with the paper standing in it. */}
      <polygon
        points={points([8, 27, 30], [54, 27, 30], [54, 35, 30], [8, 35, 30])}
        fill="#131217"
      />
      <g className={LIFT}>
        <polygon
          points={points(
            [12, 31, 30],
            [50, 31, 30],
            [50, 31, 74],
            [12, 31, 74],
          )}
          fill="#f4f1f7"
        />
        <g
          transform={`matrix(${COS} 0.5 0 1 ${project(12, 31, 74).join(" ")})`}
        >
          <text
            x={19}
            y={30}
            textAnchor="middle"
            fontSize={27}
            fontWeight={700}
            fill="#f27db3"
          >
            ?
          </text>
        </g>
      </g>
      {/* The front lip of the slot, over the foot of the paper. */}
      <polygon
        points={points(
          [8, 32.5, 30],
          [54, 32.5, 30],
          [54, 40, 30],
          [8, 40, 30],
        )}
        fill={box.top}
      />
    </Art>
  );
}

const KEYS = [
  { x: 6, y: 6, fill: "#5865f2", side: "#3a45b8", Logo: DiscordLogo },
  {
    x: 38,
    y: 6,
    fill: "#eceaf0",
    side: "#9b98a5",
    Logo: GithubLogo,
    ink: "#17161b",
  },
  { x: 6, y: 38, fill: "#e4405f", side: "#9f2740", Logo: InstagramLogo },
  { x: 38, y: 38, fill: "#d51007", side: "#8c0b05", Logo: null },
] as const;

/** Socials: four keys, one for each place to find me. */
export function SocialsArt() {
  return (
    <Art viewBox="-64 -34 128 120">
      <Shadow y={42} rx={62} ry={30} />
      <Block
        at={[0, 0, 0]}
        size={[70, 70, 9]}
        faces={{ top: "#2c2a33", left: "#4b4855", right: "#383640" }}
      />
      {KEYS.map(({ x, y, fill, side, Logo, ...key }) => {
        const ink = "ink" in key ? key.ink : "#fff";
        const cap = <rect width={26} height={26} rx={6} />;
        return (
          <g
            key={fill}
            className={LIFT}
            style={{ transitionDelay: `${x + y}ms` }}
          >
            <g fill={side}>
              {Array.from({ length: 10 }, (_, layer) => (
                <Flat key={layer} at={[x, y, 9 + layer]}>
                  {cap}
                </Flat>
              ))}
            </g>
            <Flat at={[x, y, 19]}>
              <g fill={fill}>{cap}</g>
              <g transform="translate(5.5 5.5)" style={{ color: ink }}>
                {Logo ? (
                  <Logo variant="mono" title="" width={15} height={15} />
                ) : (
                  <BrandLastfmIcon width={15} height={15} size={15} />
                )}
              </g>
            </Flat>
          </g>
        );
      })}
    </Art>
  );
}

function Book({
  at: [x, y, z],
  cover,
}: {
  at: [number, number, number];
  cover: Faces;
}) {
  return (
    <>
      <Block at={[x, y, z]} size={[52, 68, 2.5]} faces={cover} />
      <Block
        at={[x, y + 2, z + 2.5]}
        size={[50, 64, 8]}
        faces={{ top: "#f4f1f7", left: "#dcd8e2", right: "#bcb7c4" }}
      />
      <Block at={[x, y, z + 10.5]} size={[52, 68, 2.5]} faces={cover} />
    </>
  );
}

/** Docs: a stack of books, the top one with a page of lines on its cover. */
export function DocsArt() {
  return (
    <Art viewBox="-68 -46 128 120">
      <Shadow y={36} rx={60} ry={28} />
      <Book
        at={[0, 0, 0]}
        cover={{ top: "#5b6795", left: "#465079", right: "#363e60" }}
      />
      <Book
        at={[3, -3, 13]}
        cover={{ top: "#6aa48f", left: "#4f8170", right: "#3b6256" }}
      />
      <g className={LIFT}>
        <Book
          at={[-1, 1, 26]}
          cover={{ top: "#f08fbd", left: "#c26a94", right: "#985073" }}
        />
        <Flat at={[-1, 1, 39]}>
          <g fill="#fff" opacity={0.85}>
            <rect x={9} y={12} width={34} height={5} rx={2.5} />
            <rect x={9} y={22} width={26} height={3} rx={1.5} opacity={0.7} />
            <rect x={9} y={29} width={30} height={3} rx={1.5} opacity={0.7} />
          </g>
        </Flat>
      </g>
    </Art>
  );
}
