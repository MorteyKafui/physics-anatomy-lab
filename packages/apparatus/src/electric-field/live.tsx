"use client";

/**
 * The electric field's bench, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/electric-field/build.mjs. What stands on the paper is drawn once and slid to its place; the
 * colour of its charge, the supply's leads and its number are drawn here.
 *
 * It is controlled: the screen owns the set-up, and this reports what the visitor moves. Places are in
 * centimetres from the middle of the paper, x to the right and y away from the viewer.
 */
import { useRef, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";

import { iso, translateAlong, type Flat, type Projection } from "../sonometer/project";
import { FIELD_ART as ART } from "./art";

export interface FieldSphere {
  readonly x: number;
  readonly y: number;
  /** nC. */
  readonly q: number;
}
export interface FieldPlates {
  /** cm. */
  readonly gap: number;
  readonly volts: number;
}
export interface FieldSetup {
  readonly spheres: readonly FieldSphere[];
  /** In place of the spheres. */
  readonly plates: FieldPlates | null;
  readonly probe: { readonly x: number; readonly y: number };
}
/** What can be moved: a sphere by its number, or the probe. */
export type Movable = number | "probe";

export interface ElectricFieldFigureProps {
  readonly setup: FieldSetup;
  /** What the supply shows. */
  readonly supply: string;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly onMove: (what: Movable, x: number, y: number) => void;
}

const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
/** cm on the paper, and mm above it, to the drawing. */
const at = (x: number, y: number, z: number): Flat => iso([-y * 10, -x * 10, z + ART.paper], P);
const slide = (x: number, y: number) => translateAlong(P, [-y * 10, -x * 10, ART.paper]);
const RAD = Math.PI / 180;
/** Nearer the viewer is more, and is painted later. */
const depth = (x: number, y: number) =>
  -y * Math.cos(P.azimuth * RAD) - x * Math.sin(P.azimuth * RAD);
/** Pixels to a millimetre across the line of sight. */
const SCALE = P.scale * Math.sqrt(1.6);

/** Red for more positive charge, blue for more negative; stronger for more. */
export const tint = (q: number) => ({
  fill: q > 0 ? "var(--ef-plus)" : "var(--ef-minus)",
  opacity: Math.min(0.72, 0.2 + Math.abs(q) * 0.05) * Number(q !== 0),
});
export const NAMES = ["A", "B", "C"] as const;
const never = () => () => {};

export function ElectricFieldFigure(props: ElectricFieldFigureProps) {
  const { setup: s, labels, pick, letters } = props;
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<{ what: Movable; dx: number; dy: number } | null>(null);
  // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline once.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

  /** Where a press is on the level the spheres' middles are at, cm. */
  const place = (e: PointerEvent): Flat => {
    const box = host.current!.getBoundingClientRect();
    const px = ((e.clientX - box.left) * ART.width) / box.width;
    const py = ((e.clientY - box.top) * ART.height) / box.height;
    const [o, a, b] = [at(0, 0, ART.level), at(1, 0, ART.level), at(0, 1, ART.level)];
    const [ax, ay, bx, by] = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]];
    const det = ax * by - ay * bx;
    const [u, v] = [px - o[0], py - o[1]];
    return [(u * by - v * bx) / det, (v * ax - u * ay) / det];
  };
  const movable: readonly { what: Movable; x: number; y: number; near: number }[] = [
    ...s.spheres.map((b, i) => ({ what: i, x: b.x, y: b.y, near: 3 })),
    { what: "probe" as const, ...s.probe, near: 2.6 },
  ];
  const under = (e: PointerEvent) => {
    const [x, y] = place(e);
    const far = movable.map((m) => ({ ...m, off: Math.hypot(m.x - x, m.y - y) }));
    const hit = far
      .filter((m) => m.off < m.near)
      .sort((a, b) => a.off / a.near - b.off / b.near)[0];
    return hit && { what: hit.what, dx: hit.x - x, dy: hit.y - y };
  };

  const dim = (group: string) => (pick && pick !== group ? "" : undefined);
  const things = s.plates
    ? [-1, 1].map((side) => {
        const x = (side * s.plates!.gap) / 2;
        const { half, low, high } = ART.plate;
        const face = [
          [-half, low],
          [half, low],
          [half, high],
          [-half, high],
        ].map(([y, z]) =>
          at(x - 0.15, y! / 10, z!)
            .map(f1)
            .join(" "),
        );
        return {
          key: `plate${side}`,
          // A plate is a wall across the bench: the left one stands before all to its right.
          depth: -side * 1000 - x,
          node: (
            <g
              key={`plate${side}`}
              data-thing="plates"
              data-dim={dim("plates")}
              data-see={side < 0 ? "" : undefined}
            >
              <g transform={slide(x, 0)} dangerouslySetInnerHTML={{ __html: ART.plates }} />
              <path
                className="ef-tint"
                d={`M${face.join("L")}Z`}
                style={{ fill: tint(-side).fill, opacity: 0.12 + s.plates!.volts / 25_000 }}
              />
            </g>
          ),
        };
      })
    : s.spheres.map((b, i) => {
        const [cx, cy] = at(b.x, b.y, ART.level);
        const mark = b.q === 0 ? "" : b.q > 0 ? "+" : "−";
        return {
          key: `sphere${i}`,
          depth: depth(b.x, b.y) * 10,
          node: (
            <g key={`sphere${i}`} data-thing="spheres" data-sphere={i} data-dim={dim("spheres")}>
              <g transform={slide(b.x, b.y)} dangerouslySetInnerHTML={{ __html: ART.sphere }} />
              <circle
                className="ef-tint"
                cx={f1(cx)}
                cy={f1(cy)}
                r={f1(ART.radius * SCALE)}
                style={tint(b.q)}
              />
              <text className="ef-mark" x={f1(cx)} y={f1(cy) + 6}>
                {mark}
              </text>
            </g>
          ),
        };
      });
  const inside = s.plates && Math.abs(s.probe.x) < s.plates.gap / 2;
  things.push({
    key: "probe",
    depth: s.plates
      ? inside
        ? 0
        : -Math.sign(s.probe.x) * 2000
      : depth(s.probe.x, s.probe.y) * 10,
    node: (
      <g
        key="probe"
        data-thing="probe"
        data-dim={dim("probe")}
        transform={slide(s.probe.x, s.probe.y)}
        dangerouslySetInnerHTML={{ __html: ART.probe }}
      />
    ),
  });
  things.sort((a, b) => a.depth - b.depth);
  const casts = [
    ...(s.plates
      ? [-1, 1].map((side) => [ART.casts.plate, (side * s.plates!.gap) / 2, 0] as const)
      : s.spheres.map((b) => [ART.casts.sphere, b.x, b.y] as const)),
    [ART.casts.probe, s.probe.x, s.probe.y] as const,
  ];
  const leads =
    s.plates &&
    ART.posts.map(([u, x, z], k) => {
      const [ax, ay] = iso([x, -u, z], P);
      // To the top far corner of its plate.
      const [bx, by] = at(((k ? 1 : -1) * s.plates!.gap) / 2, 9.6, ART.plate.high);
      return `M${f1(ax)} ${f1(ay)}C${f1(ax - 6)} ${f1(ay - 54)} ${f1(bx + 60)} ${f1(by - 44 - 12 * (1 - k))} ${f1(bx)} ${f1(by)}`;
    });
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot =
          group === "probe"
            ? at(s.probe.x, s.probe.y, ART.level + 6)
            : group === "spheres"
              ? s.spheres[0] && !s.plates
                ? at(s.spheres[0].x, s.spheres[0].y, ART.level + ART.radius)
                : undefined
              : group === "plates"
                ? s.plates
                  ? at(-s.plates.gap / 2, 0, ART.plate.high)
                  : undefined
                : at(25.6, 9.6, 46);
        return spot ? [{ group, letter, x: f1(spot[0]), y: f1(spot[1] - 18) }] : [];
      });
  return (
    <div
      ref={host}
      className="iso-stage ef-stage"
      style={
        {
          aspectRatio: `${ART.width} / ${ART.height}`,
          "--iso-ar": ART.width / ART.height,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        const hit = e.button === 0 ? under(e) : undefined;
        if (!hit) return;
        held.current = hit;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.stopPropagation();
      }}
      onPointerMove={(e) => {
        const h = held.current;
        if (!h) {
          e.currentTarget.style.cursor = under(e) ? "grab" : "";
          return;
        }
        const [x, y] = place(e);
        props.onMove(h.what, x + h.dx, y + h.dy);
      }}
      onPointerUp={() => (held.current = null)}
      onPointerCancel={() => (held.current = null)}
    >
      {drawn && (
        <svg
          className="iso-svg ef-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g
            ref={(g) => {
              const text = g?.querySelector("[data-supply]");
              if (text) text.textContent = props.supply;
            }}
            data-dim={dim("supply")}
            dangerouslySetInnerHTML={BENCH}
          />
          {casts.map(([html, x, y], i) => (
            <g key={i} transform={slide(x, y)} dangerouslySetInnerHTML={{ __html: html }} />
          ))}
          {things.map((t) => t.node)}
          {leads?.map((d, k) => (
            <g key={k}>
              <path className="ef-lead" data-red={k ? undefined : ""} d={d} />
              <path className="ef-shine" d={d} />
            </g>
          ))}
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden>
              <rect className="ef-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="ef-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
const BENCH = { __html: ART.bench };
