import { useId, type ReactNode } from "react";

import { MIXTURES_ART, type MixturesArtItem, type MixturesVessel } from "./mixtures-art";

/**
 * The method of mixtures bench drawn with the Anatomy kit (figures/method-of-mixtures/build.mjs):
 * the lagged calorimeter with its lid, thermometer and stirrer, the beaker on its tripod over the
 * Bunsen burner, the measuring cylinder, the top-pan balance and the metal block. One drawing for
 * both mixtures experiments: each shows the parts its method uses.
 *
 * The figure draws a given state and does no physics: the volumes, the thermometer's reading, how
 * much of the poured water still lies on top and what the balance shows all come from the heat
 * model and the instruments (packages/experiments).
 */

export const MIXTURES_PARTS = [
  "calorimeter",
  "thermometer",
  "stirrer",
  "beaker",
  "tripod",
  "burner",
  "cylinder",
  "balance",
  "block",
] as const;
export type MixturesPart = (typeof MIXTURES_PARTS)[number];
export type BlockPlace = "air" | "beaker" | "calorimeter" | "balance";

type Pt = { x: number; y: number };
const ART = MIXTURES_ART;
export const MIXTURES_VIEWBOX = { x: 0, y: 0, width: ART.width, height: ART.height };

const pt = (p: readonly number[]): Pt => ({ x: p[0]!, y: p[1]! });
const plus = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });
const times = (v: readonly number[], s: number): Pt => ({ x: v[0]! * s, y: v[1]! * s });
const translate = (o: Pt) =>
  Math.abs(o.x) > 0.005 || Math.abs(o.y) > 0.005
    ? `translate(${o.x.toFixed(2)} ${o.y.toFixed(2)})`
    : undefined;
const f1 = (n: number) => n.toFixed(1);

/** A ring of points round a vessel's axis at height h (units above its floor). */
function ellipse(v: MixturesVessel, h: number, r = v.r, n = 36): Pt[] {
  const c = plus(pt(v.floor), times(v.up, h));
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI;
    return plus(c, plus(times(v.ex, r * Math.cos(a)), times(v.ey, r * Math.sin(a))));
  });
}
/** The convex hull of points, as a closed path (a column of water seen from the camera). */
function hull(points: Pt[]): string {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, q) <= 0)
      lower.pop();
    lower.push(q);
  }
  const upper: Pt[] = [];
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, q) <= 0)
      upper.pop();
    upper.push(q);
  }
  const ring = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  return `M${ring.map((q) => `${f1(q.x)},${f1(q.y)}`).join("L")}Z`;
}
const closed = (ring: Pt[]) => `M${ring.map((q) => `${f1(q.x)},${f1(q.y)}`).join("L")}Z`;

/** Water in a glass vessel, as a column up to its surface. */
function Water({ v, cm3, warm = 0 }: { v: MixturesVessel; cm3: number; warm?: number }) {
  if (cm3 <= 0) return null;
  const h = cm3 * v.perCm3;
  return (
    <g data-water>
      <path d={hull([...ellipse(v, 0), ...ellipse(v, h)])} className="pa-water" />
      <path d={closed(ellipse(v, h))} className="pa-water-top" />
      {warm > 0.02 && (
        <path
          d={hull([...ellipse(v, h * 0.55), ...ellipse(v, h)])}
          className="pa-water-warm"
          opacity={Math.min(1, warm)}
        />
      )}
    </g>
  );
}

export interface MixturesFigureProps {
  /** The parts on the bench; by default all of them. */
  parts?: readonly MixturesPart[];
  /** The water in each vessel, cm³ (1 g of water is 1 cm³). */
  water?: Partial<Record<"calorimeter" | "beaker" | "cylinder", number>>;
  /** How much of the poured water still lies on top, unmixed, from 0 to 1. */
  layered?: number;
  /** What the thermometer in the calorimeter shows, °C. */
  thermometer?: number;
  /** The lid on the calorimeter; off, it is held up with what it carries. */
  covered?: boolean;
  /** The stirrer's place in its stroke, from 0 (down) to 1 (up). */
  stroke?: number;
  /** Where the metal block hangs. */
  block?: BlockPlace;
  /** Drops of boiling water on the block: it was not shaken. */
  wet?: boolean;
  /** What the balance's display shows, or nothing when it is off. */
  display?: string | undefined;
  /** The burner alight. */
  flame?: boolean;
  highlight?: MixturesPart | undefined;
  letters?: Partial<Record<MixturesPart, string>>;
  /** Taken apart: 0 assembled, 1 fully apart. */
  apart?: number;
  viewBox?: string;
  label?: string;
  className?: string;
  place?: { x: number; y: number; width: number; height: number };
}

function apartShare(piece: string, apart: number): number {
  const { order, stagger } = ART.apart;
  const i = (order as readonly string[]).indexOf(piece);
  if (i < 0) return 0;
  const t = apart * (1 + (order.length - 1) * stagger) - i * stagger;
  return Math.min(1, Math.max(0, t));
}
function explode(piece: string, apart: number): Pt {
  const out = ART.apart.out[piece];
  if (!out || apart <= 0) return { x: 0, y: 0 };
  const s = apartShare(piece, apart);
  return { x: out.by[0] * s, y: out.by[1] * s };
}

export function MixturesFigure({
  parts = MIXTURES_PARTS,
  water = {},
  layered = 0,
  thermometer = 28,
  covered = true,
  stroke = 0,
  block = "air",
  wet = false,
  display,
  flame = true,
  highlight,
  letters,
  apart = 0,
  viewBox = `0 0 ${ART.width} ${ART.height}`,
  label,
  className,
  place,
}: MixturesFigureProps) {
  const id = useId().replace(/:/g, "");
  const has = (p: string) => p === "bench" || parts.includes(p as MixturesPart);
  const lid: Pt = plus(covered ? { x: 0, y: 0 } : pt(ART.lidOff), explode("lid", apart));
  const stir: Pt = plus(lid, times(ART.stroke, Math.max(0, Math.min(1, stroke))));
  const blockAt = plus(pt(ART.blockAt[block]), explode("block", apart));
  const beaker = explode("beaker", apart);
  // In the calorimeter with the lid on, the block cannot be seen: only its thread, from the lid.
  const blockHidden = block === "calorimeter" && covered;
  const offsetOf = (item: MixturesArtItem): Pt =>
    item.slot === "lid"
      ? lid
      : item.slot === "stirrer"
        ? stir
        : item.slot === "block"
          ? blockAt
          : item.part === "beaker"
            ? beaker
            : { x: 0, y: 0 };

  const blockItems = ART.items.filter((i) => i.slot === "block");
  const drawItem = (item: MixturesArtItem, i: number) => (
    <g
      key={i}
      data-part={item.part}
      data-slot={item.slot}
      data-material={ART.materials[item.part]}
      data-lit={highlight === item.part ? "" : undefined}
      transform={translate(offsetOf(item))}
      dangerouslySetInnerHTML={{
        __html:
          item.part === "bench"
            ? // The worktop carries each part's shadow; a part not on the bench takes its own away.
              item.svg.replace(/<path class="iso-halo" data-shadow="(\w+)"[^>]*\/>/g, (s, of) =>
                has(of) ? s : "",
              )
            : item.svg,
      }}
    />
  );
  const blockGroup =
    has("block") && !blockHidden ? (
      <g key="block" data-block={block}>
        {blockItems.map((item, i) => drawItem(item, 1000 + i))}
        {wet && block !== "beaker" && (
          <circle
            cx={ART.thread.from[0] + blockAt.x + 2}
            cy={ART.thread.from[1] + blockAt.y + 14}
            r={1.1}
            className="pa-water-top"
          />
        )}
      </g>
    ) : null;
  const thread = has("block") ? (
    <path
      data-thread
      className="pa-thread"
      d={`M${f1(ART.thread.from[0] + blockAt.x)},${f1(ART.thread.from[1] + blockAt.y)}l${f1(ART.thread.up[0])},${f1(ART.thread.up[1])}`}
    />
  ) : null;

  const v = ART.vessels;
  const mercuryTop = plus(
    pt(ART.mercury.zero),
    times(ART.mercury.perC, Math.max(0, Math.min(ART.mercury.max, thermometer))),
  );
  const rimRing = ellipse(
    { ...v.calorimeter, floor: [ART.rim.centre[0], ART.rim.centre[1]] },
    0,
    ART.rim.r,
  );

  const body: ReactNode[] = [];
  ART.items.forEach((item, i) => {
    if (!has(item.part) || item.slot === "block") return;
    if (item.tag === "flame" && !flame) return;
    body.push(drawItem(item, i));
    // The block in the beaker hangs in its water: seen through the glass, under the water.
    if (item.part === "beaker" && item.tag === "glass" && block === "beaker") body.push(blockGroup);
    if (apart > 0) return;
    if (item.part === "beaker" && item.tag === "glass" && (water.beaker ?? 0) > 0)
      body.push(
        <g key="water-beaker" transform={translate(beaker)}>
          <Water v={v.beaker} cm3={water.beaker!} />
        </g>,
      );
    if (item.part === "cylinder" && item.tag === "glass")
      body.push(<Water key="water-cylinder" v={v.cylinder} cm3={water.cylinder ?? 0} />);
    // With the lid off, the water in the calorimeter is seen through the copper can's rim.
    if (item.tag === "inside" && !covered && (water.calorimeter ?? 0) > 0) {
      body.push(
        <g key="water-calorimeter">
          <defs>
            <clipPath id={`${id}-rim`}>
              <path d={closed(rimRing)} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${id}-rim)`}>
            <path
              d={closed(ellipse(v.calorimeter, water.calorimeter! * v.calorimeter.perCm3))}
              className="pa-water-top"
            />
            {layered > 0.02 && (
              <path
                d={closed(ellipse(v.calorimeter, water.calorimeter! * v.calorimeter.perCm3))}
                className="pa-water-warm"
                opacity={Math.min(1, layered)}
              />
            )}
          </g>
        </g>,
      );
      if (block === "calorimeter") body.push(blockGroup);
    }
  });
  if (block !== "beaker" && !(block === "calorimeter" && !covered)) body.push(blockGroup);

  return (
    <svg
      viewBox={viewBox}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`iso iso-svg pa-figure${className ? ` ${className}` : ""}`}
      {...(place
        ? { ...place, style: { width: place.width, height: place.height, overflow: "hidden" } }
        : {})}
    >
      {body}
      {apart <= 0 && has("thermometer") && (
        <g data-mercury transform={translate(lid)}>
          <path
            className="pa-mercury"
            d={`M${f1(ART.mercury.zero[0])},${f1(ART.mercury.zero[1] + 6)}L${f1(mercuryTop.x)},${f1(mercuryTop.y)}`}
          />
        </g>
      )}
      {apart <= 0 && thread}
      {apart <= 0 && has("balance") && display !== undefined && (
        <text
          transform={ART.display}
          x={0}
          y={0}
          fontSize={5.2}
          className="pa-lcd-text"
          data-display
        >
          {display}
        </text>
      )}
      {letters && (
        <g className="pa-letters">
          {(Object.entries(letters) as [MixturesPart, string][])
            .filter(([p]) => has(p))
            .map(([p, letter]) => {
              const base = ART.letters[p]!;
              const o =
                p === "block"
                  ? blockAt
                  : p === "thermometer" || p === "stirrer"
                    ? lid
                    : p === "beaker"
                      ? beaker
                      : { x: 0, y: 0 };
              return (
                <g key={p} data-letter={p}>
                  <rect
                    x={base[0] + o.x - 8}
                    y={base[1] + o.y - 8}
                    width={16}
                    height={16}
                    className="pa-tag"
                  />
                  <text
                    x={base[0] + o.x}
                    y={base[1] + o.y + 4}
                    textAnchor="middle"
                    fontSize={11}
                    className="pa-tag-text"
                  >
                    {letter}
                  </text>
                </g>
              );
            })}
        </g>
      )}
    </svg>
  );
}

/** A part's box in the drawing at rest, with room round it. */
export function mixturesPartBox(part: MixturesPart, pad = 10) {
  const b = ART.boxes[part]!;
  return {
    x: b[0] - pad,
    y: b[1] - pad,
    width: b[2] - b[0] + 2 * pad,
    height: b[3] - b[1] + 2 * pad,
  };
}

/** One part on its own, for its card or the shelf: as it is, or taken apart. */
export function MixturesPartView({
  part,
  apart = false,
  label,
  className,
}: {
  part: MixturesPart;
  apart?: boolean;
  label?: string;
  className?: string;
}) {
  const items = ART.items.filter((i) => i.part === part);
  const b = mixturesPartBox(part);
  const moves = items.map((i) => (apart && i.card ? i.card : ([0, 0] as const)));
  const grow = {
    left: Math.max(0, ...moves.map(([x]) => -x)),
    right: Math.max(0, ...moves.map(([x]) => x)),
    up: Math.max(0, ...moves.map(([, y]) => -y)),
    down: Math.max(0, ...moves.map(([, y]) => y)),
  };
  return (
    <svg
      viewBox={`${b.x - grow.left} ${b.y - grow.up} ${b.width + grow.left + grow.right} ${b.height + grow.up + grow.down}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`iso iso-svg pa-figure${className ? ` ${className}` : ""}`}
    >
      {items.map((item, i) => (
        <g
          key={i}
          transform={apart && item.card ? `translate(${item.card[0]} ${item.card[1]})` : undefined}
          dangerouslySetInnerHTML={{ __html: item.svg }}
        />
      ))}
    </svg>
  );
}
