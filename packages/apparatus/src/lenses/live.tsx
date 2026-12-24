"use client";

/**
 * The lenses' bench, live (Simulations, ADR 0049): the converging lens experiments' own drawing
 * (../converging-lens-figure.tsx), with a slide of one letter in the lamp's window, what covers the
 * lens, the rays, and the picture on the screen. Nothing of the bench is drawn twice.
 *
 * It is controlled: the screen owns the set-up, and this reports what the visitor does to the
 * drawing (drags the lamp or the screen along the bench, presses the keys).
 */
import { useRef, useSyncExternalStore, type CSSProperties } from "react";

import { CONCAVE_GLASS } from "../converging-lens-art";
import {
  axisPoint,
  LENS_VIEWBOX,
  LensFigure,
  scaleAt,
  type LensPart,
} from "../converging-lens-figure";
import { Picture, raysOf, Slide, Stop, type LensSetup, type Ray } from "./light";

/** Where the lens stands on the scale, m, and what the bench leaves on each side of it, cm. */
const LENS_AT = 0.46;
export const LENS_BENCH = { object: [5, 40], screen: [8, 50] } as const;
const PARTS = ["rule", "raybox", "lens", "screen"] as const;

export interface LensesFigureProps {
  readonly setup: LensSetup;
  readonly layers: { readonly rays: boolean; readonly labels: boolean };
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly valueText: string;
  /** cm from the lens. */
  readonly onScreen: (cm: number) => void;
  readonly onObject: (cm: number) => void;
  /** Space or Enter on the bench: cover half the lens, or uncover it. */
  readonly onCover: () => void;
}

const never = () => () => {};
const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const line = (m0: number, y0: number, m1: number, y1: number) => {
  const [p, q] = [axisPoint(m0, y0), axisPoint(m1, y1)];
  return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
};
const Rays = ({ rays, d }: { rays: readonly Ray[]; d: (r: Ray) => string }) =>
  rays.map((r, i) => (
    <path key={i} className="le-ray" data-foot={r.from < 0 || undefined} d={d(r)} />
  ));

export function LensesFigure(props: LensesFigureProps) {
  const { setup: s, layers, pick } = props;
  // Drawn by the browser alone, as the other benches are, so it is kept offline once.
  const here = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const host = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; what: "screen" | "object"; from: number; at: number } | null>(
    null,
  );
  const lamp = LENS_AT - s.object / 100;
  const rays = layers.rays ? raysOf(s, LENS_BENCH.screen[1] + 4) : [];
  const metres = (clientX: number, clientY: number) => {
    const b = host.current!.getBoundingClientRect();
    const scale = LENS_VIEWBOX.width / (b.width || 1);
    return scaleAt({ x: (clientX - b.left) * scale, y: (clientY - b.top) * scale });
  };
  const slide = (cm: number) => props.onScreen(clamp(Math.round(cm * 10) / 10, LENS_BENCH.screen));
  return (
    <div
      ref={host}
      className="iso-stage le-stage"
      tabIndex={0}
      role="slider"
      aria-label={props.label}
      aria-valuemin={LENS_BENCH.screen[0]}
      aria-valuemax={LENS_BENCH.screen[1]}
      aria-valuenow={s.screen}
      aria-valuetext={props.valueText}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const at = metres(e.clientX, e.clientY);
        const what = at < LENS_AT - 0.02 ? "object" : "screen";
        drag.current = { id: e.pointerId, what, at, from: s[what] };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const by = (metres(e.clientX, e.clientY) - d.at) * 100;
        if (d.what === "screen") slide(d.from + by);
        else props.onObject(clamp(Math.round((d.from - by) * 10) / 10, LENS_BENCH.object));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const by = e.shiftKey ? 1 : 0.1;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") slide(s.screen + by);
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") slide(s.screen - by);
        else if (e.key === "Home") slide(LENS_BENCH.screen[0]);
        else if (e.key === "End") slide(LENS_BENCH.screen[1]);
        else if (e.key === " " || e.key === "Enter") props.onCover();
        else return;
        e.preventDefault();
      }}
      // Sized from the start, so nothing moves when the drawing is put in.
      style={
        {
          aspectRatio: `${LENS_VIEWBOX.width} / ${LENS_VIEWBOX.height}`,
          "--iso-ar": LENS_VIEWBOX.width / LENS_VIEWBOX.height,
        } as CSSProperties
      }
    >
      {here && (
        <LensFigure
          className="le-svg"
          parts={PARTS}
          at={{ raybox: lamp, lens: LENS_AT, screen: LENS_AT + s.screen / 100 }}
          highlight={(pick as LensPart | null) ?? undefined}
          glass={s.focalLength < 0 ? CONCAVE_GLASS : undefined}
          letters={layers.labels ? props.letters : undefined}
          draw={{
            slide: <Slide />,
            lens: <Stop opening={s.opening} half={s.half} />,
            screen: (
              <g transform="scale(.01)">
                <Picture setup={s} bench />
              </g>
            ),
          }}
          behind={{
            // From the lens to the screen, which is further off; then from the lamp to the lens.
            lens: (
              <Rays
                rays={rays.filter((r) => !r.stopped)}
                d={(r) => line(LENS_AT, r.lens / 100, LENS_AT + r.end / 100, r.lands / 100)}
              />
            ),
            raybox: <Rays rays={rays} d={(r) => line(lamp, r.from / 100, LENS_AT, r.lens / 100)} />,
          }}
        />
      )}
    </div>
  );
}
