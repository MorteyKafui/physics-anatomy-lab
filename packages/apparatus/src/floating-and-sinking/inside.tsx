"use client";

/**
 * What cannot be seen: a cut through the beaker, with the liquid pressing on every side of the block,
 * more the deeper it is, and the three forces on the block: its weight, the upthrust and the thread.
 */
import { BEAKER, BLOCK_WIDE, RISE, type FloatSetup } from "./live";

export interface FloatInsideProps {
  readonly setup: FloatSetup;
  /** The hole in it, as a share of its volume. */
  readonly hollow: number;
  /** N. */
  readonly weight: number;
  readonly upthrust: number;
  readonly pull: number;
  /** The liquid's density over water's. */
  readonly dense: number;
  /** The arrows of pressure are shown. */
  readonly presses: boolean;
  readonly reads: string;
  readonly words: {
    readonly title: string;
    readonly weight: string;
    readonly upthrust: string;
    readonly pull: string;
    readonly pressure: string;
  };
  readonly label: string;
}
const f1 = (v: number) => Math.round(v * 10) / 10;
/** An arrow in mm, from its tail, y down. */
const arrow = (x: number, y: number, dx: number, dy: number, thick: number) => {
  const long = Math.hypot(dx, dy);
  if (long < 1) return "";
  const [ux, uy] = [dx / long, dy / long];
  const head = Math.min(thick * 3.4, long * 0.6);
  const [bx, by] = [x + dx - ux * head, y + dy - uy * head];
  const at = (px: number, py: number, k: number) => `${f1(px - uy * k)} ${f1(py + ux * k)}`;
  const [t, h] = [thick / 2, thick * 1.5];
  return `M${at(x, y, t)}L${at(bx, by, t)}L${at(bx, by, h)}L${f1(x + dx)} ${f1(y + dy)}L${at(bx, by, -h)}L${at(bx, by, -t)}L${at(x, y, -t)}Z`;
};
/** The longest force and the pressure at 10 cm of water, as drawn, mm. */
const LONG = 52;
const PRESS = 24;

export function FloatInside(p: FloatInsideProps) {
  const { setup: s } = p;
  const [r, tall] = [BEAKER.radius * 10, BEAKER.height * 10];
  // y goes down from the still surface before the block went in.
  const surface = -RISE * s.under * 10;
  const floor = BEAKER.filled * 10;
  const low = surface + s.depth * 10;
  const high = low - s.height * 10;
  const half = BLOCK_WIDE * 5;
  const press = (y: number) =>
    y <= surface
      ? 0
      : Math.max(0, Math.min(44, ((y - surface) / 100) * PRESS * Math.sqrt(p.dense)));
  const pushes: string[] = [];
  if (p.presses) {
    for (const x of [-24, -12, 0, 12, 24]) {
      const [up, down] = [press(low), press(high)];
      pushes.push(arrow(x, low + up + 1, 0, -up, 1.3), arrow(x, high - down - 1, 0, down, 1.3));
    }
    for (let y = high + 5; y < low; y += 9) {
      const side = press(y);
      pushes.push(
        arrow(-half - side - 1, y, side, 0, 1.3),
        arrow(half + side + 1, y, -side, 0, 1.3),
      );
    }
  }
  const most = Math.max(p.weight, p.upthrust, 1e-9);
  const long = (force: number) => (force / most) * LONG;
  const middle = (low + high) / 2;
  const hole = Math.sqrt(p.hollow);
  return (
    <div className="fl-in">
      <span className="fl-in-title">
        {p.words.title}
        <span className="fl-in-reads">{p.reads}</span>
      </span>
      <svg viewBox="-80 -92 160 236" role="img" aria-label={p.label}>
        <rect
          className="fl-in-liquid"
          data-liquid={s.liquid}
          x={-r}
          y={f1(surface)}
          width={2 * r}
          height={f1(floor - surface)}
        />
        <path className="fl-in-glass" d={`M${-r} ${floor - tall}V${floor}H${r}V${floor - tall}`} />
        <path className="fl-press" d={pushes.join("")} />
        <g className="fl-block" data-block={s.material}>
          <rect
            data-side="front"
            x={-half}
            y={f1(high)}
            width={2 * half}
            height={f1(s.height * 10)}
          />
        </g>
        {p.hollow > 0 && (
          <rect
            className="fl-hole"
            x={f1(-half * hole)}
            y={f1(middle - s.height * 5 * hole)}
            width={f1(2 * half * hole)}
            height={f1(s.height * 10 * hole)}
          />
        )}
        <path
          className="fl-in-thread"
          d={s.slack ? `M0 ${f1(high)}C-14 ${f1(high - 18)} 12 -74 0 -92` : `M0 ${f1(high)}V-92`}
        />
        <path
          className="fl-force"
          data-force="weight"
          d={arrow(-9, middle, 0, long(p.weight), 3.4)}
        />
        <path
          className="fl-force"
          data-force="upthrust"
          d={arrow(9, middle, 0, -long(p.upthrust), 3.4)}
        />
        <path className="fl-force" data-force="pull" d={arrow(0, high, 0, -long(p.pull), 3.4)} />
      </svg>
      <ul className="fl-key">
        <li data-force="weight">{p.words.weight}</li>
        <li data-force="upthrust">{p.words.upthrust}</li>
        <li data-force="pull">{p.words.pull}</li>
        {p.presses && <li data-force="pressure">{p.words.pressure}</li>}
      </ul>
    </div>
  );
}
