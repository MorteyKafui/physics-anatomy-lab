"use client";

/**
 * The force on a wire, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/force-on-a-wire/build.mjs. The magnets on the pan, the card that carries the wire and the
 * supply's leads change with the set-up, so they are drawn here.
 *
 * On the bench the magnets' field goes to the right, from the north pole to the south one, and a
 * positive current comes toward the viewer when the wire lies along the poles. It is controlled: the
 * screen owns the set-up, and this reports how far the visitor turns the wire.
 */
import { useRef, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";

import { iso, type Flat, type Projection } from "../sonometer/project";
import { WIRE_ART as ART } from "./art";

export interface WireSetup {
  /** cm. */
  readonly gap: number;
  readonly wire: number;
  /** Between the wire and the field, degrees. */
  readonly angle: number;
  /** A, positive along the wire. */
  readonly current: number;
  /** The poles have changed places: the south one is on the left. */
  readonly swapped: boolean;
  /** The upward force on the wire, mN. */
  readonly force: number;
}
export interface WireFigureProps {
  readonly setup: WireSetup;
  readonly grams: string;
  readonly amps: string;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** Turned to so many degrees from the field. */
  readonly onTurn: (angle: number) => void;
}
/** The magnets' poles: along them and up them, and each magnet's depth, cm. */
export const POLES = { length: 6, height: 4, depth: 1.2 } as const;

type Spot = readonly [u: number, x: number, z: number];
const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const path = (...spots: Spot[]) => `M${spots.map((s) => at(s).map(f1).join(" ")).join("L")}`;
const BASE = 4;
const FLOOR = ART.pan + BASE;
const LEVEL = FLOOR + (POLES.height * 10) / 2;

/** A block, of which the top, the front and the left side are seen. */
function Block({ u, x, z, kind }: { u: Pair; x: Pair; z: Pair; kind: string }) {
  return (
    <g className="fw-block" data-block={kind}>
      <path
        data-side="left"
        d={`${path([u[0], x[0], z[0]], [u[0], x[1], z[0]], [u[0], x[1], z[1]], [u[0], x[0], z[1]])}Z`}
      />
      <path
        data-side="front"
        d={`${path([u[0], x[1], z[0]], [u[1], x[1], z[0]], [u[1], x[1], z[1]], [u[0], x[1], z[1]])}Z`}
      />
      <path
        data-side="top"
        d={`${path([u[0], x[0], z[1]], [u[1], x[0], z[1]], [u[1], x[1], z[1]], [u[0], x[1], z[1]])}Z`}
      />
    </g>
  );
}
type Pair = readonly [number, number];

function Arrow({ from, to, kind }: { from: Flat; to: Flat; kind: string }) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (long < 3) return null;
  const [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const head = Math.min(13, long * 0.6);
  const [bx, by] = [to[0] - ux * head, to[1] - uy * head];
  const w = head * 0.45;
  return (
    <g className="fw-arrow" data-kind={kind}>
      <path d={`M${from.map(f1).join(" ")}L${f1(bx)} ${f1(by)}`} />
      <path
        data-head=""
        d={`M${to.map(f1).join(" ")}L${f1(bx - uy * w)} ${f1(by + ux * w)}L${f1(bx + uy * w)} ${f1(by - ux * w)}Z`}
      />
    </g>
  );
}
const never = () => () => {};
const BENCH = { __html: ART.bench };
const ARM = { __html: ART.armArt };

export function WireFigure(props: WireFigureProps) {
  const { setup: s, labels, letters, pick } = props;
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<{ x: number; angle: number } | null>(null);
  // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline once.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const half = (s.gap * 10) / 2;
  const deep = POLES.depth * 10;
  const long = (POLES.length * 10) / 2;
  const high: Pair = [FLOOR, FLOOR + POLES.height * 10];
  const turn = (s.angle * Math.PI) / 180;
  const [du, dx] = [Math.cos(turn), Math.sin(turn)];
  /** A place on the card: along the wire from its middle, and how high, mm. */
  const card = (along: number, z: number): Spot => [along * du, along * dx, z];
  const w = s.wire * 5;
  const wide = Math.max(w + 5, 16);
  const top = ART.arm + 2;
  const middle = at([0, 0, LEVEL]);
  const lift =
    Math.sign(s.force) * Math.min(96, 14 + Math.abs(s.force) * 3) * Number(s.force !== 0);
  const north = <T,>(a: T, b: T) => (s.swapped ? b : a);
  const lead = (k: 0 | 1) => {
    const [a, b] = [at(ART.posts[k] as unknown as Spot), at([k ? 22 : -10, 2, ART.arm + 10])];
    return `M${a.map(f1).join(" ")}C${f1(a[0] + 10)} ${f1(a[1] - 90)} ${f1(b[0] - 70)} ${f1(b[1] - 50 + 24 * k)} ${b.map(f1).join(" ")}`;
  };
  const place = (e: PointerEvent): Flat => {
    const box = host.current!.getBoundingClientRect();
    return [
      ((e.clientX - box.left) * ART.width) / box.width,
      ((e.clientY - box.top) * ART.height) / box.height,
    ];
  };
  const onCard = (e: PointerEvent) => {
    const [x, y] = place(e);
    return Math.abs(x - middle[0]) < 70 && y > at([0, 0, top])[1] && y < middle[1] + 12;
  };
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot: Spot | undefined =
          group === "magnets"
            ? [-half - deep, long, high[1]]
            : group === "wire"
              ? card(-wide * 0.6, (LEVEL + top) / 2 + 16)
              : (ART.spots[group as keyof typeof ART.spots] as unknown as Spot | undefined);
        if (!spot) return [];
        const [x, y] = at(spot);
        return [{ group, letter, x: f1(x), y: f1(y - 20) }];
      });
  return (
    <div
      ref={host}
      className="iso-stage fw-stage"
      data-pick={pick ?? undefined}
      style={
        {
          aspectRatio: `${ART.width} / ${ART.height}`,
          "--iso-ar": ART.width / ART.height,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        if (e.button !== 0 || !onCard(e)) return;
        held.current = { x: place(e)[0], angle: s.angle };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.stopPropagation();
      }}
      onPointerMove={(e) => {
        if (!held.current) {
          e.currentTarget.style.cursor = onCard(e) ? "ew-resize" : "";
          return;
        }
        // Drawn to the right, the wire turns toward the field.
        props.onTurn(held.current.angle - (place(e)[0] - held.current.x) * 0.6);
      }}
      onPointerUp={() => (held.current = null)}
      onPointerCancel={() => (held.current = null)}
    >
      {drawn && (
        <svg
          className="iso-svg fw-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g
            ref={(g) => {
              for (const [name, text] of [
                ["grams", props.grams],
                ["amps", props.amps],
              ] as const) {
                const el = g?.querySelector(`[data-digits="${name}"]`);
                if (el) el.textContent = text;
              }
            }}
            dangerouslySetInnerHTML={BENCH}
          />
          <g className="fw-part" data-kind="magnets">
            <Block
              u={[-half - deep, half + deep]}
              x={[-long, long]}
              z={[ART.pan, FLOOR]}
              kind="base"
            />
            <Block
              u={[half, half + deep]}
              x={[-long, long]}
              z={high}
              kind={north("south", "north")}
            />
          </g>
          <g className="fw-part" data-kind="wire">
            <path
              className="fw-card"
              d={`${path(card(-wide, LEVEL - 4), card(wide, LEVEL - 4), card(wide, top), card(-wide, top))}Z`}
            />
            <path
              className="fw-track"
              d={path(
                card(-Math.min(w, 8), top),
                card(-w, top - 14),
                card(-w, LEVEL),
                card(w, LEVEL),
                card(w, top - 14),
                card(Math.min(w, 8), top),
              )}
            />
          </g>
          {s.current !== 0 && (
            <Arrow
              from={at(card(-Math.sign(s.current) * w * 0.55, LEVEL))}
              to={at(card(Math.sign(s.current) * w * 0.75, LEVEL))}
              kind="current"
            />
          )}
          <g className="fw-part" data-kind="magnets" data-near="">
            <Block
              u={[-half - deep, -half]}
              x={[-long, long]}
              z={high}
              kind={north("north", "south")}
            />
            {([-1, 1] as const).map((side) => {
              const [x, y] = at([side * (half + deep / 2), long, (high[0] + high[1]) / 2]);
              return (
                <text key={side} className="fw-pole" x={f1(x)} y={f1(y + 6)}>
                  {side < 0 !== s.swapped ? "N" : "S"}
                </text>
              );
            })}
          </g>
          <g className="fw-part" data-kind="stand" dangerouslySetInnerHTML={ARM} />
          {([1, 0] as const).map((k) => (
            <g key={k}>
              <path className="fw-lead" data-red={k ? undefined : ""} d={lead(k)} />
              <path className="fw-shine" d={lead(k)} />
            </g>
          ))}
          <Arrow from={middle} to={[middle[0], middle[1] - lift]} kind="force" />
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden>
              <rect className="fw-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="fw-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
