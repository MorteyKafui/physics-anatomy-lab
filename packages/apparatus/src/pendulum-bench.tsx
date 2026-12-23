import { shadowsOf } from "./shadows";
import {
  CORRECT_ASSEMBLY,
  LENGTHS,
  type Assembly,
  type PendulumPart,
  type PendulumSlot,
} from "@pa/experiments";
import { memo } from "react";

import { PENDULUM_ART, type PendulumArtItem } from "./pendulum-art";

/**
 * Each part's real material (packages/ui materials.css): a cast-iron base, a chrome rod, aluminium
 * bosses, a brass bob, a boxwood rule, a black stopwatch and an iroko bench. The line drawing
 * (<html data-colour="line">) ignores them.
 */
const MATERIAL: Record<PendulumArtItem["part"], string | undefined> = {
  bench: "bench-wood",
  base: "cast-iron",
  rod: "chrome",
  clamp: "aluminium",
  cork: undefined,
  thread: "thread",
  bob: "brass",
  watch: "black-plastic",
  rule: "rule",
};

/**
 * The simple pendulum at the edge of a laboratory bench, as the WASSCE guide sets it up, drawn
 * with the Anatomy kit (figures/pendulum/build.mjs): a retort stand with a heavy base, its rod,
 * boss head and clamp; the split cork gripping the thread; the bob; a metre rule clamped upright
 * behind the thread; and a digital stopwatch on the bench. The bob is the one red-orange part.
 *
 * The figure draws a given state. It does no physics: the caller passes the bob's angle and the
 * stopwatch's reading from packages/experiments, so what moves is the model, not an animation.
 * While the student builds, only the parts on the bench are drawn, and the slots a part could go
 * to are lit. The kit's styles are in pendulum.css (the `pa-figure` class).
 */

export interface PendulumBenchProps {
  /** The bob's angle from the vertical, radians; positive is toward the viewer's right. */
  angle: number;
  /** The stopwatch's reading, s, shown on its display. */
  stopwatchSeconds: number;
  /** Pivot to the centre of the bob, m. The drawing is to scale. */
  length?: number;
  /** Which parts are on the bench, and where. Defaults to the finished set-up. */
  assembly?: Assembly;
  /** Slots where something was put wrongly, ringed in red at once. */
  wrong?: readonly PendulumSlot[];
  /** Slots to light: where the part being placed can go. */
  lit?: readonly PendulumSlot[];
  /** A count to show beside the mark, for the coach's demonstration. */
  markLabel?: string;
  /** Part of the drawing to show, in its own units; the magnifier uses it to zoom. */
  viewBox?: string;
  /** Accessible description of what the figure shows. Omit for a decorative copy. */
  label?: string;
  className?: string;
  /**
   * Letters to key parts by, as the WASSCE guide asks of a diagram ("A: retort stand"), for
   * labelled exports and the Labels switch. Parts not on the bench are not lettered.
   */
  letters?: Partial<Record<PendulumPart | "rule", string>>;
  /** Draw the letters as numbered pins (black discs), as a print sheet keys its parts. */
  pins?: boolean;
  /** Show the metre rule and its clamp. By default, once the thread is on. */
  rule?: boolean;
  /** A part to light, as the part cards and the coach do. */
  highlight?: PendulumPart | "rule";
  /**
   * Which layer to draw: everything (the default), the still parts only, or only what moves (the
   * thread, the bob, the stopwatch's display). The lab lays a moving layer over a still one, so a
   * frame of the swing repaints a few shapes, not the whole apparatus (master plan, "Performance
   * budgets": 30 fps on the benchmark phone).
   */
  layer?: "all" | "still" | "moving";
  /**
   * Taken apart: 0 assembled, 1 fully apart. The stopwatch slides aside, the cork, thread and bob
   * rise out of the clamp, then the stand lifts out of the base, each starting a little after the
   * one before (the build's audit proves nothing passes through anything on the way). Animate it
   * from outside, with a spring; the figure only draws the pose it is given.
   */
  apart?: number;
  /** Where to place the figure inside another drawing (a nested svg), in that drawing's units. */
  place?: { x: number; y: number; width: number; height: number };
  /** Placed and cropped short of the floor, fade out at the foot (the default) rather than stop. */
  fade?: boolean;
}

export const BENCH_VIEWBOX = { width: PENDULUM_ART.width, height: PENDULUM_ART.height };

type Pt = { x: number; y: number };
const pt = ([x, y]: readonly [number, number]): Pt => ({ x, y });
const A = PENDULUM_ART.anchors;
const PIVOT = pt(A.pivot!);
const ARM_TIE = pt(A.armTie!);
const { y: ALONG, z: UP } = PENDULUM_ART.perMetre;
const BOB_R = PENDULUM_ART.bobRadius;

/**
 * The stand and the pendulum at 0.800 m, without the bench's legs: the crop a practical card or
 * the experiment page shows.
 */
export const PENDULUM_CARD_VIEWBOX = (() => {
  const bob = PIVOT.y + 0.8 * Math.hypot(...UP) + BOB_R;
  const top = Math.min(...Object.values(A).map(([, y]) => y)) - 40;
  return {
    x: 0,
    y: Math.max(0, top),
    width: PENDULUM_ART.width,
    height: bob + 24 - Math.max(0, top),
  };
})();

/**
 * The lab's view: the whole stand and the pendulum at its longest length (packages/experiments,
 * LENGTHS), without the bench's legs, so the apparatus is drawn as large as the screen allows.
 */
export const PENDULUM_LAB_VIEWBOX = (() => {
  const bob = PIVOT.y + LENGTHS.max * Math.hypot(...UP) + BOB_R;
  const top = Math.max(0, Math.min(...Object.values(A).map(([, y]) => y)) - 40);
  return { x: 0, y: top, width: PENDULUM_ART.width, height: bob + 28 - top };
})();

/** Where the thread hangs from: the cork, or the clamp arm it was wrongly tied round. */
const pivotOf = (a: Assembly) => (a.thread === "clamp-arm" ? ARM_TIE : PIVOT);

/** The bob's centre for a length (m) and an angle (radians), in drawing units. */
function bobAt(pivot: Pt, length: number, angle: number): Pt {
  const s = length * Math.sin(angle);
  const c = length * Math.cos(angle);
  // A positive angle swings toward -y, which is to the right on screen.
  return { x: pivot.x - s * ALONG[0] - c * UP[0], y: pivot.y - s * ALONG[1] - c * UP[1] };
}

/** The point each slot sits at in the drawing, for lighting it and snapping a dropped part. */
export function slotPoint(slot: PendulumSlot, a: Assembly = CORRECT_ASSEMBLY, length = 0.8): Pt {
  if (slot === "thread-end") return bobAt(pivotOf(a), length, 0);
  return pt(A[slot]!);
}

/** How close, in drawing units, a dropped part must land to snap into a slot. */
export const SNAP_RADIUS = 48;

/** The nearest of the candidate slots within the snap radius of a point, if any. */
export function snapSlot(
  point: Pt,
  candidates: readonly PendulumSlot[],
  a: Assembly,
  radius = SNAP_RADIUS,
): PendulumSlot | undefined {
  let best: PendulumSlot | undefined;
  let bestD = radius;
  for (const s of candidates) {
    const q = slotPoint(s, a);
    const d = Math.hypot(point.x - q.x, point.y - q.y);
    if (d <= bestD) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

type Shown = ReadonlySet<PendulumArtItem["part"]>;
const visible = (item: PendulumArtItem, shown: Shown) =>
  shown.has(item.part) && !(item.unless && shown.has(item.unless));

const ITEMS = PENDULUM_ART.items;
/** The two slots, in the painter's order the build settled (either may come first). */
const SLOTS = ITEMS.flatMap((item, i) => (item.slot ? [{ slot: item.slot, at: i }] : []));
const [FIRST, SECOND] = SLOTS as [(typeof SLOTS)[number], (typeof SLOTS)[number]];
const BEFORE = ITEMS.slice(0, FIRST.at);
const BETWEEN = ITEMS.slice(FIRST.at + 1, SECOND.at);
const AFTER = ITEMS.slice(SECOND.at + 1);

/**
 * The whole figure with room above it for the parts that rise when it is taken apart: the view a
 * part card or the landing page's Assembled ↔ Apart slider needs.
 */
export const PENDULUM_APART_VIEWBOX = (() => {
  const rise = Math.max(0, ...Object.values(PENDULUM_ART.apart.out).map((o) => -o.by[1]));
  return { x: 0, y: -rise, width: PENDULUM_ART.width, height: PENDULUM_ART.height + rise };
})();

/** Each assembly's share of the way out at a pose: staggered, each a little after the one before. */
export function apartShare(piece: string, apart: number): number {
  const { order, stagger } = PENDULUM_ART.apart;
  const i = (order as readonly string[]).indexOf(piece);
  if (i < 0) return 0;
  const t = apart * (1 + (order.length - 1) * stagger) - i * stagger;
  return Math.min(1, Math.max(0, t));
}

/** How far a part has moved on screen, and nearer the viewer, at a pose. */
function explodeOffset(part: string, apart: number) {
  const piece = PENDULUM_ART.apart.pieces[part];
  const out = piece ? PENDULUM_ART.apart.out[piece] : undefined;
  if (!piece || !out || apart <= 0) return { x: 0, y: 0, lift: 0 };
  const s = apartShare(piece, apart);
  return { x: out.by[0] * s, y: out.by[1] * s, lift: out.lift * s };
}
const shift = (o: { x: number; y: number }) =>
  o.x || o.y ? `translate(${o.x.toFixed(2)} ${o.y.toFixed(2)})` : undefined;

/**
 * The parts that never move, drawn once for each set of parts on the bench: a frame of the swing
 * redraws only the thread, the bob and the stopwatch's display (master plan, "Performance budgets").
 */
const Static = memo(function Static({
  items,
  shown,
  highlight,
}: {
  items: readonly PendulumArtItem[];
  shown: string;
  highlight: string | undefined;
}) {
  const parts = new Set(shown.split(" ")) as Shown;
  return (
    <>
      {items.map((item, i) =>
        visible(item, parts) ? (
          <g
            key={i}
            data-part={item.part}
            data-material={MATERIAL[item.part]}
            data-lit={highlight === item.part ? "" : undefined}
            dangerouslySetInnerHTML={{
              __html:
                item.part === "bench"
                  ? shadowsOf(item.svg, (p) => parts.has(p as PendulumArtItem["part"]))
                  : item.svg,
            }}
          />
        ) : null,
      )}
    </>
  );
});

export function PendulumBench({
  angle,
  stopwatchSeconds,
  length = 0.8,
  assembly = CORRECT_ASSEMBLY,
  lit = [],
  wrong = [],
  markLabel,
  viewBox = `0 0 ${BENCH_VIEWBOX.width} ${BENCH_VIEWBOX.height}`,
  label,
  className,
  letters,
  pins = false,
  rule,
  highlight,
  place,
  layer = "all",
  apart = 0,
  fade = true,
}: PendulumBenchProps) {
  const exploded = apart > 0;
  const offsetOf = (part: string) => explodeOffset(part, apart);
  const still = layer !== "moving";
  const moving = layer !== "still";
  const a = assembly;
  const has = (p: keyof Assembly) => a[p] !== undefined;
  const pivot = pivotOf(a);
  const swing = has("bob") ? angle : 0;
  const bob = bobAt(pivot, length, swing);
  const rest = bobAt(pivot, length, 0);
  const top = {
    x: bob.x + UP[0] * (BOB_R / Math.hypot(...UP)),
    y: bob.y + UP[1] * (BOB_R / Math.hypot(...UP)),
  };
  const showRule = rule ?? has("thread");
  const shown = [
    "bench",
    ...(Object.keys(a) as PendulumPart[]).filter((p) => a[p] !== undefined),
    ...(showRule ? ["rule"] : []),
  ].join(" ");
  // The mark: a short line across the rule, level with the bob at rest, that passes are counted at.
  const mark = 0.035;
  const letterAt = (part: PendulumPart | "rule"): Pt => {
    const at =
      part === "thread"
        ? bobAt(pivot, length * 0.45, 0)
        : part === "bob"
          ? { x: bob.x + BOB_R + 10, y: bob.y + 4 }
          : pt(PENDULUM_ART.letters[part]!);
    const o = offsetOf(part);
    return { x: at.x + o.x, y: at.y + o.y };
  };

  const threadNode = moving && has("thread") && (
    <g data-part="thread" data-material="thread" data-lit={highlight === "thread" ? "" : undefined}>
      {/* The timing mark belongs to the assembled bench. */}
      {!exploded && (
        <path
          className="pa-mark"
          d={`M${rest.x - ALONG[0] * mark},${rest.y - ALONG[1] * mark}L${rest.x + ALONG[0] * mark},${rest.y + ALONG[1] * mark}`}
        />
      )}
      {a.thread === "clamp-arm" && (
        <ellipse className="pa-thread" cx={pivot.x} cy={pivot.y - 1} rx={4} ry={2} fill="none" />
      )}
      <path
        className="pa-thread"
        d={`M${pivot.x},${pivot.y}L${has("bob") ? top.x : rest.x},${has("bob") ? top.y : rest.y}`}
      />
    </g>
  );
  const bobNode = moving && has("bob") && (
    <g
      data-part="bob"
      data-material="brass"
      className="pa-bob"
      data-lit={highlight === "bob" ? "" : undefined}
    >
      <circle cx={bob.x} cy={bob.y} r={BOB_R} className="pa-bob-body" />
      <circle
        cx={bob.x - BOB_R * 0.32}
        cy={bob.y - BOB_R * 0.36}
        r={BOB_R * 0.38}
        className="pa-bob-light"
      />
      <circle cx={bob.x} cy={bob.y} r={BOB_R} className="pa-bob-edge" />
      <circle cx={top.x} cy={top.y} r={1.1} className="pa-bob-hook" />
    </g>
  );
  const slotNode = (slot: "thread" | "bob") => (slot === "thread" ? threadNode : bobNode);

  return (
    <svg
      viewBox={viewBox}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`iso iso-svg pa-figure${className ? ` ${className}` : ""}`}
      {...(place
        ? {
            ...place,
            // The kit's .iso-svg sizes a figure to its box; placed in another drawing, it takes
            // the size it is given there.
            // Cropped, it fades out at the foot instead of stopping on a hard edge.
            style: {
              width: place.width,
              height: place.height,
              overflow: "hidden",
              ...(fade ? { maskImage: "linear-gradient(to bottom, black 80%, transparent)" } : {}),
            },
          }
        : {})}
    >
      {exploded ? (
        // Taken apart: every item moved by its assembly's share and drawn in the order its depth
        // has at this pose (key + lift × share), as the kit re-sorts an explode.
        ITEMS.map((item, i) => ({ item, i, o: offsetOf(item.part) }))
          .filter(({ item }) => item.slot || visible(item, new Set(shown.split(" ")) as Shown))
          .sort((x, y) => x.item.key + x.o.lift - (y.item.key + y.o.lift))
          .map(({ item, i, o }) =>
            item.slot ? (
              <g key={i} transform={shift(o)}>
                {slotNode(item.slot)}
              </g>
            ) : (
              <g
                key={i}
                data-part={item.part}
                data-material={MATERIAL[item.part]}
                transform={shift(o)}
                dangerouslySetInnerHTML={{
                  __html:
                    item.part === "bench"
                      ? shadowsOf(item.svg, (p) => shown.split(" ").includes(p), true)
                      : item.svg,
                }}
              />
            ),
          )
      ) : (
        <>
          {still && <Static items={BEFORE} shown={shown} highlight={highlight} />}
          {slotNode(FIRST.slot)}
          {still && <Static items={BETWEEN} shown={shown} highlight={highlight} />}
          {slotNode(SECOND.slot)}
          {still && <Static items={AFTER} shown={shown} highlight={highlight} />}
        </>
      )}
      {moving && has("watch") && (
        <text
          className="pa-lcd-text"
          transform={`${shift(offsetOf("watch")) ?? ""} ${PENDULUM_ART.lcd}`.trim()}
          fontSize={8.5}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {stopwatchSeconds.toFixed(2)}
        </text>
      )}
      {moving && markLabel !== undefined && has("thread") && (
        <text x={rest.x - 22} y={rest.y + 5} textAnchor="end" fontSize={16} className="pa-label">
          {markLabel}
        </text>
      )}
      {/* Letters keying the parts, beside each one (the legend gives their names). */}
      {letters && (
        <g className="pa-letters">
          {(Object.entries(letters) as [PendulumPart | "rule", string][])
            .filter(([part]) => (part === "rule" ? showRule : a[part] !== undefined))
            // The thread's and the bob's letters move with them.
            .filter(([part]) => (part === "thread" || part === "bob" ? moving : still))
            .map(([part, letter]) => {
              const at = letterAt(part);
              return pins ? (
                <g key={part} data-letter={part}>
                  <circle cx={at.x} cy={at.y} r={9} className="pa-pin" />
                  <text
                    x={at.x}
                    y={at.y + 4}
                    textAnchor="middle"
                    fontSize={11}
                    className="pa-pin-text"
                  >
                    {letter}
                  </text>
                </g>
              ) : (
                <g key={part} data-letter={part}>
                  <rect x={at.x - 8} y={at.y - 8} width={16} height={16} className="pa-tag" />
                  <text
                    x={at.x}
                    y={at.y + 4}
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
      {/* Where the part being placed can go */}
      {(still ? wrong : []).map((s) => {
        const p = slotPoint(s, a, length);
        return (
          <circle key={`wrong-${s}`} data-wrong={s} cx={p.x} cy={p.y} r={12} className="pa-wrong" />
        );
      })}
      {(still ? lit : []).map((s) => {
        const p = slotPoint(s, a, length);
        return <circle key={s} data-bench-slot={s} cx={p.x} cy={p.y} r={16} className="pa-slot" />;
      })}
    </svg>
  );
}

/** A part's box in the drawing, with room round it. The thread and bob are drawn at 0.800 m. */
export function partBox(part: PendulumPart | "rule", pad = 14) {
  if (part === "thread" || part === "bob") {
    const bob = bobAt(PIVOT, 0.8, 0);
    const box =
      part === "bob"
        ? [bob.x - BOB_R, bob.y - BOB_R, bob.x + BOB_R, bob.y + BOB_R]
        : [Math.min(PIVOT.x, bob.x) - 4, PIVOT.y, Math.max(PIVOT.x, bob.x) + 4, bob.y];
    return {
      x: box[0]! - pad,
      y: box[1]! - pad,
      width: box[2]! - box[0]! + 2 * pad,
      height: box[3]! - box[1]! + 2 * pad,
    };
  }
  const [x0, y0, x1, y1] = PENDULUM_ART.boxes[part]!;
  return { x: x0 - pad, y: y0 - pad, width: x1 - x0 + 2 * pad, height: y1 - y0 + 2 * pad };
}

/**
 * One part on its own, as a part card shows it: as it is ("real look"), or taken apart, each of
 * its pieces drawn a step further out along the screen's diagonal so the reader sees what it is
 * made of.
 */
export function PendulumPartView({
  part,
  apart = false,
  label,
  className,
}: {
  part: PendulumPart | "rule";
  apart?: boolean;
  label?: string;
  className?: string;
}) {
  const items = ITEMS.filter((i) => i.part === part && !i.slot);
  const step = { x: 14, y: -10 };
  const spread = apart ? items.length - 1 : 0;
  const b = partBox(part);
  const box = {
    x: b.x - (apart ? 0 : 0),
    y: b.y + spread * step.y,
    width: b.width + spread * step.x,
    height: b.height - spread * step.y,
  };
  const bob = bobAt(PIVOT, 0.8, 0);
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-material={MATERIAL[part]}
      className={`iso iso-svg pa-figure${className ? ` ${className}` : ""}`}
    >
      {items.map((item, i) => (
        <g
          key={i}
          transform={apart ? `translate(${i * step.x} ${i * step.y})` : undefined}
          dangerouslySetInnerHTML={{ __html: item.svg }}
        />
      ))}
      {part === "thread" && (
        <path className="pa-thread" d={`M${PIVOT.x},${PIVOT.y}L${bob.x},${bob.y - BOB_R}`} />
      )}
      {part === "bob" && (
        <g className="pa-bob">
          <circle cx={bob.x} cy={bob.y} r={BOB_R} className="pa-bob-body" />
          <circle
            cx={bob.x - BOB_R * 0.32}
            cy={bob.y - BOB_R * 0.36}
            r={BOB_R * 0.38}
            className="pa-bob-light"
          />
          <circle cx={bob.x} cy={bob.y} r={BOB_R} className="pa-bob-edge" />
          <circle
            cx={apart ? bob.x : bob.x}
            cy={apart ? bob.y - BOB_R - 5 : bob.y - BOB_R}
            r={1.1}
            className="pa-bob-hook"
          />
        </g>
      )}
    </svg>
  );
}
