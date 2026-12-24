import { memo, useId, type ReactNode } from "react";

import { LENS_ART, type LensArtItem, type LensArtPart } from "./converging-lens-art";

/**
 * The converging lens bench drawn with the Anatomy kit (figures/converging-lens/build.mjs): the
 * optical bench and its scale, and riding on it the illuminated object with its cross-wire gauze,
 * the lens, the white screen, and the object and search pins. One drawing for both lens
 * experiments: each shows the parts its method uses.
 *
 * The figure draws a given state and does no physics: the caller passes where each holder stands,
 * the gauze's and the pins' heights, and the image on the screen, all from packages/experiments.
 * Each part is in its real material (packages/ui materials.css); the line drawing ignores them.
 */

/** The apparatus, as the part cards and the shelf name it. */
export const LENS_PARTS = ["rule", "raybox", "lens", "screen", "pin-object", "pin-search"] as const;
export type LensPart = (typeof LENS_PARTS)[number];
/** The parts that ride on the bench and move along it. */
export type LensHolder = Exclude<LensPart, "rule">;
export const LENS_HOLDERS: readonly LensHolder[] = [
  "raybox",
  "pin-object",
  "lens",
  "pin-search",
  "screen",
];

type Pt = { x: number; y: number };
const ART = LENS_ART;

/** The whole drawing, in its own units. */
export const LENS_VIEWBOX = { x: 0, y: 0, width: ART.width, height: ART.height };

/** Where a holder at `m` metres along the scale is moved from its place in the drawing. */
function along(holder: LensHolder, m: number): Pt {
  const s = m - ART.rest[holder];
  return { x: ART.perMetre[0] * s, y: ART.perMetre[1] * s };
}
const up = (m: number): Pt => ({ x: ART.upPerMetre[0] * m, y: ART.upPerMetre[1] * m });
const plus = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });
const translate = (o: Pt) =>
  Math.abs(o.x) > 0.005 || Math.abs(o.y) > 0.005
    ? `translate(${o.x.toFixed(2)} ${o.y.toFixed(2)})`
    : undefined;

/** A plane across the bench through a point of the drawing at rest: metres to the right and down. */
const plane = ([x, y]: readonly [number, number]) => {
  const { across, up: rise } = ART.screenFace;
  return `matrix(${across[0]} ${across[1]} ${-rise[0]} ${-rise[1]} ${x} ${y})`;
};
/** A point in the drawing on the axis's upright plane: m along the scale, and m above the axis. */
export function axisPoint(m: number, height: number): Pt {
  const o = along("lens", m);
  return plus({ x: ART.lensCentre[0], y: ART.lensCentre[1] }, plus(o, up(height)));
}

/** A holder's centre mark (the index tongue's point) with the holder at `m` metres. */
export function markAt(holder: LensHolder, m: number): Pt {
  const p = ART.marks[holder]!;
  return plus({ x: p[0], y: p[1] }, along(holder, m));
}

/** The place along the scale, m, nearest a point in the drawing (for dragging a holder). */
export function scaleAt(p: Pt): number {
  const [x0, y0] = ART.scale.zero;
  const [x1, y1] = ART.scale.end;
  const dx = x1 - x0;
  const dy = y1 - y0;
  return ((p.x - x0) * dx + (p.y - y0) * dy) / (dx * dx + dy * dy);
}

/** The point in the drawing at `m` metres along the scale's front edge. */
export function scalePoint(m: number): Pt {
  const [x0, y0] = ART.scale.zero;
  const [x1, y1] = ART.scale.end;
  return { x: x0 + (x1 - x0) * m, y: y0 + (y1 - y0) * m };
}

/** Each assembly's share of the way out at a pose: staggered, each a little after the one before. */
function apartShare(piece: string, apart: number): number {
  const { order, stagger } = ART.apart;
  const i = (order as readonly string[]).indexOf(piece);
  if (i < 0) return 0;
  const t = apart * (1 + (order.length - 1) * stagger) - i * stagger;
  return Math.min(1, Math.max(0, t));
}
function explodeOffset(part: string, apart: number): Pt {
  const out = ART.apart.out[part];
  if (!out || apart <= 0) return { x: 0, y: 0 };
  const s = apartShare(part, apart);
  return { x: out.by[0] * s, y: out.by[1] * s };
}

/** The image on the screen's card, in metres on the card: what the model says the screen shows. */
export interface ScreenImageProps {
  /** Half the image's height, m (the gauze's half-height times the magnification). */
  half: number;
  /** The blur patch's diameter on the card, m: 0 is sharp. */
  blur: number;
  /** The image's centre, m above the axis (negative below). */
  offset: number;
}

export interface LensFigureProps {
  /** The holders on the bench; by default all of them. */
  parts?: readonly LensPart[];
  /** Where each holder stands, m along the scale (its centre mark). */
  at?: Partial<Record<LensHolder, number>>;
  /** The gauze's centre, m above the axis. */
  gauze?: number;
  /** Each pin's tip, m above the axis. */
  tips?: Partial<Record<"pin-object" | "pin-search", number>>;
  /** The image on the screen, or none. */
  image?: ScreenImageProps | undefined;
  /**
   * What the lenses simulation draws in the bench's own planes, across to the right and down, in
   * metres: another slide in place of the gauze, a card on the lens, and the light on the screen.
   */
  draw?: { slide?: ReactNode; lens?: ReactNode; screen?: ReactNode };
  /** Another lens's glass in place of the converging one's: CONCAVE_GLASS (converging-lens-art.ts). */
  glass?: string | undefined;
  /** Drawn just behind a holder, in the drawing's units: light on its way past it. */
  behind?: Partial<Record<LensHolder, ReactNode>>;
  /** A part to light, as the part cards and the coach do. */
  highlight?: LensPart | undefined;
  /** Holders whose centre mark the coach points at: ringed in the accent. */
  marks?: readonly LensHolder[];
  /** Holders marked wrong, ringed at once. */
  wrong?: readonly LensHolder[];
  /** Where the coach shows a holder should go (Show me): a ring at that place on the scale. */
  target?: { holder: LensHolder; at: number } | undefined;
  /** Letters keying the parts (the Labels switch, labelled exports). */
  letters?: Partial<Record<LensPart, string>> | undefined;
  /** Taken apart: 0 assembled, 1 fully apart (each holder lifts off the bed). */
  apart?: number;
  viewBox?: string;
  /** Accessible description; omit for a decorative copy. */
  label?: string;
  className?: string;
  /** Where to place the figure inside another drawing (a nested svg), in that drawing's units. */
  place?: { x: number; y: number; width: number; height: number };
}

const ITEMS = ART.items;
const STILL = ITEMS.filter((i) => !i.slot && i.tag !== "over");
const OVER = ITEMS.filter((i) => i.tag === "over");
const holderOf = (i: LensArtItem): LensHolder | undefined =>
  i.slot ? (i.part as LensHolder) : undefined;

/** The bench and the rule, drawn once: a holder's move repaints only the holder. */
const Still = memo(function Still({ highlight }: { highlight: string | undefined }) {
  return (
    <>
      {STILL.map((item, i) => (
        <g
          key={i}
          data-part={item.part}
          data-material={ART.materials[item.part]}
          data-lit={highlight === item.part ? "" : undefined}
          dangerouslySetInnerHTML={{ __html: item.svg }}
        />
      ))}
    </>
  );
});

/**
 * The image on the card: a patch of the lamp's light with the gauze's wires across it, inverted
 * (which a cross does not show) and spread by the blur, so it is sharp only where the model says.
 */
function CardImage({
  image,
  origin,
  id,
  flat = false,
}: {
  image: ScreenImageProps;
  origin: Pt;
  id: string;
  /** Drawn face-on, in metres (the close-up), not on the bench's card. */
  flat?: boolean;
}) {
  const f = ART.screenFace;
  // Local units are metres on the card: across (toward the viewer) and down.
  const m = flat
    ? undefined
    : `matrix(${f.across[0]} ${f.across[1]} ${-f.up[0]} ${-f.up[1]} ${origin.x} ${origin.y})`;
  const h = Math.max(0.0005, image.half);
  const b = Math.max(0, image.blur);
  // The light spread over the blur patch: dimmer as the patch grows beside the image.
  const light = Math.min(1, (h / (h + b)) ** 2);
  const wire = Math.max(0.0004, h * 0.05);
  // Local y runs down the card; the offset is up.
  const y = -image.offset;
  return (
    <g data-image transform={m}>
      <defs>
        <clipPath id={`${id}-card`}>
          <rect x={-f.wide} y={-f.half} width={2 * f.wide} height={2 * f.half} />
        </clipPath>
        <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={b / 2.4} />
        </filter>
      </defs>
      <g clipPath={`url(#${id}-card)`}>
        <g filter={b > 0.0002 ? `url(#${id}-blur)` : undefined} opacity={0.35 + 0.65 * light}>
          <rect x={-h} y={y - h} width={2 * h} height={2 * h} className="pa-image-light" />
          {[-0.5, 0.5].map((d) => (
            <g key={d}>
              <rect
                x={-h}
                y={y + d * h - wire / 4}
                width={2 * h}
                height={wire / 2}
                className="pa-image-wire pa-image-mesh"
              />
              <rect
                x={d * h - wire / 4}
                y={y - h}
                width={wire / 2}
                height={2 * h}
                className="pa-image-wire pa-image-mesh"
              />
            </g>
          ))}
          <rect x={-h} y={y - wire / 2} width={2 * h} height={wire} className="pa-image-wire" />
          <rect x={-wire / 2} y={y - h} width={wire} height={2 * h} className="pa-image-wire" />
        </g>
      </g>
    </g>
  );
}

export function LensFigure({
  parts = LENS_PARTS,
  at = {},
  gauze = 0,
  tips = {},
  image,
  draw = {},
  glass,
  behind = {},
  highlight,
  marks = [],
  wrong = [],
  target,
  letters,
  apart = 0,
  viewBox = `${LENS_VIEWBOX.x} ${LENS_VIEWBOX.y} ${LENS_VIEWBOX.width} ${LENS_VIEWBOX.height}`,
  label,
  className,
  place,
}: LensFigureProps) {
  const id = useId().replace(/:/g, "");
  const has = (p: LensPart) => parts.includes(p);
  const placeOf = (h: LensHolder) => at[h] ?? ART.rest[h];
  const offsetOf = (h: LensHolder) => plus(along(h, placeOf(h)), explodeOffset(h, apart));
  // Holders far along the bench first, the nearest last (ART.nearer).
  const holders = LENS_HOLDERS.filter(has).sort((a, b) => ART.nearer * (placeOf(a) - placeOf(b)));
  const extra = (item: LensArtItem): Pt =>
    item.slot === "gauze"
      ? up(gauze)
      : item.slot === "pin-object-needle"
        ? up(tips["pin-object"] ?? 0)
        : item.slot === "pin-search-needle"
          ? up(tips["pin-search"] ?? 0)
          : { x: 0, y: 0 };

  const ring = (h: LensHolder, cls: string) => {
    const p = plus(
      ART.marks[h] ? { x: ART.marks[h]![0], y: ART.marks[h]![1] } : { x: 0, y: 0 },
      offsetOf(h),
    );
    return (
      <circle key={`${cls}-${h}`} data-mark-ring={h} cx={p.x} cy={p.y} r={7} className={cls} />
    );
  };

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
      <Still highlight={highlight} />
      {holders.map((h) => {
        const o = offsetOf(h);
        const holder = (
          <g
            key={h}
            data-part={h}
            data-holder={h}
            data-material={ART.materials[h]}
            data-lit={highlight === h ? "" : undefined}
            transform={translate(o)}
          >
            {ITEMS.filter((i) => holderOf(i) === h).map((item, i) => (
              <g key={i}>
                {item.slot === "gauze" && draw.slide ? (
                  <g transform={plane(ART.gauze)}>{draw.slide}</g>
                ) : (
                  <g
                    data-slot={item.slot}
                    transform={translate(extra(item))}
                    dangerouslySetInnerHTML={{
                      __html: item.tag === "glass" && glass ? glass : item.svg,
                    }}
                  />
                )}
                {item.tag === "card" && draw.screen && (
                  <g transform={plane(ART.screenFace.centre)}>{draw.screen}</g>
                )}
                {item.tag === "card" && image && apart <= 0 && (
                  <CardImage
                    id={id}
                    image={image}
                    origin={{ x: ART.screenFace.centre[0], y: ART.screenFace.centre[1] }}
                  />
                )}
              </g>
            ))}
            {h === "lens" && draw.lens && <g transform={plane(ART.lensCentre)}>{draw.lens}</g>}
          </g>
        );
        return behind[h] ? [<g key={`behind-${h}`}>{behind[h]}</g>, holder] : holder;
      })}
      {OVER.map((item, i) => (
        <g
          key={`over-${i}`}
          data-part={item.part}
          data-material={ART.materials[item.part]}
          dangerouslySetInnerHTML={{ __html: item.svg }}
        />
      ))}
      {apart <= 0 && marks.filter(has).map((h) => ring(h, "pa-slot"))}
      {apart <= 0 && wrong.filter(has).map((h) => ring(h, "pa-wrong"))}
      {apart <= 0 && target && has(target.holder) && (
        <circle
          data-target={target.holder}
          cx={markAt(target.holder, target.at).x}
          cy={markAt(target.holder, target.at).y}
          r={6}
          className="pa-slot"
        />
      )}
      {letters && (
        <g className="pa-letters">
          {(Object.entries(letters) as [LensPart, string][])
            .filter(([p]) => has(p))
            .map(([p, letter]) => {
              const base = ART.letters[p]!;
              const o = p === "rule" ? { x: 0, y: 0 } : offsetOf(p);
              const x = base[0] + o.x;
              const y = base[1] + o.y;
              return (
                <g key={p} data-letter={p}>
                  <rect x={x - 8} y={y - 8} width={16} height={16} className="pa-tag" />
                  <text x={x} y={y + 4} textAnchor="middle" fontSize={11} className="pa-tag-text">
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
export function lensPartBox(part: LensPart, pad = 10) {
  const b = ART.boxes[part]!;
  return {
    x: b[0] - pad,
    y: b[1] - pad,
    width: b[2] - b[0] + 2 * pad,
    height: b[3] - b[1] + 2 * pad,
  };
}

/**
 * A view of the bench round some holders where the model puts them: a close-up the lab shows
 * while focusing (the screen) or looking for parallax (the pins), as a viewBox string.
 */
export function closeUpViewBox(
  holders: readonly LensHolder[],
  atM: Partial<Record<LensHolder, number>>,
  pad = 8,
): string {
  const boxes = holders.map((h) => {
    const b = lensPartBox(h, pad);
    const o = along(h, atM[h] ?? ART.rest[h]);
    return [b.x + o.x, b.y + o.y, b.x + b.width + o.x, b.y + b.height + o.y];
  });
  const x0 = Math.min(...boxes.map((b) => b[0]!));
  const y0 = Math.min(...boxes.map((b) => b[1]!));
  const x1 = Math.max(...boxes.map((b) => b[2]!));
  const y1 = Math.max(...boxes.map((b) => b[3]!));
  return `${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}`;
}

/**
 * The screen's card face-on, as a student sees it leaning in to judge the image: the card in its
 * frame with the same image the bench's card shows, in metres.
 */
export function ScreenCard({
  image,
  label,
  className,
}: {
  image: ScreenImageProps | undefined;
  label?: string;
  className?: string;
}) {
  const id = `card${useId().replace(/:/g, "")}`;
  const f = ART.screenFace;
  const rim = 0.004;
  return (
    <svg
      viewBox={`${-f.wide - rim} ${-f.half - rim} ${2 * (f.wide + rim)} ${2 * (f.half + rim)}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`iso iso-svg pa-figure${className ? ` ${className}` : ""}`}
    >
      <g data-material="black-plastic">
        <rect
          className="iso-fill pa-card-frame"
          x={-f.wide - rim}
          y={-f.half - rim}
          width={2 * (f.wide + rim)}
          height={2 * (f.half + rim)}
        />
      </g>
      <g data-material="screen-white">
        <rect className="iso-fill" x={-f.wide} y={-f.half} width={2 * f.wide} height={2 * f.half} />
      </g>
      {image && <CardImage id={id} image={image} origin={{ x: 0, y: 0 }} flat />}
    </svg>
  );
}

/**
 * One part on its own, as a part card or the shelf shows it: as it is, or taken apart, its pieces
 * moved the way the part really comes apart.
 */
export function LensPartView({
  part,
  apart = false,
  label,
  className,
}: {
  part: LensPart;
  apart?: boolean;
  label?: string;
  className?: string;
}) {
  const items = ITEMS.filter((i) => i.part === part);
  const b = lensPartBox(part);
  const moves = items.map((i) => (apart && i.card ? i.card : ([0, 0] as const)));
  const grow = {
    left: Math.max(0, ...moves.map(([x]) => -x)),
    right: Math.max(0, ...moves.map(([x]) => x)),
    up: Math.max(0, ...moves.map(([, y]) => -y)),
    down: Math.max(0, ...moves.map(([, y]) => y)),
  };
  const box = {
    x: b.x - grow.left,
    y: b.y - grow.up,
    width: b.width + grow.left + grow.right,
    height: b.height + grow.up + grow.down,
  };
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`iso iso-svg pa-figure${className ? ` ${className}` : ""}`}
    >
      <g data-material={ART.materials[part as LensArtPart]}>
        {items.map((item, i) => (
          <g
            key={i}
            transform={
              apart && item.card ? `translate(${item.card[0]} ${item.card[1]})` : undefined
            }
            dangerouslySetInnerHTML={{ __html: item.svg }}
          />
        ))}
      </g>
    </svg>
  );
}
