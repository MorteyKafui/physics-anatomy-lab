"use client";

/**
 * What cannot be seen: the magnets and the wire from the end, with the field between the poles and the
 * way the force goes, and under it the same from above, with the angle between the wire and the field.
 */
import { POLES, type WireSetup } from "./live";

export interface WireInsideProps {
  readonly setup: WireSetup;
  /** The field's lines between the poles as a path, in mm, y down; empty while they are put away. */
  readonly lines: string;
  readonly reads: string;
  readonly words: {
    readonly title: string;
    readonly end: string;
    readonly above: string;
    readonly field: string;
    readonly current: string;
    readonly force: string;
  };
  readonly label: string;
}
const f1 = (v: number) => Math.round(v * 10) / 10;

function Arrow({
  x0,
  y0,
  x1,
  y1,
  kind,
}: Record<"x0" | "y0" | "x1" | "y1", number> & { kind: string }) {
  const long = Math.hypot(x1 - x0, y1 - y0);
  if (long < 1) return null;
  const [ux, uy] = [(x1 - x0) / long, (y1 - y0) / long];
  const head = Math.min(4.5, long * 0.6);
  const [bx, by] = [x1 - ux * head, y1 - uy * head];
  return (
    <g className="fw-arrow" data-kind={kind}>
      <path d={`M${f1(x0)} ${f1(y0)}L${f1(bx)} ${f1(by)}`} />
      <path
        data-head=""
        d={`M${f1(x1)} ${f1(y1)}L${f1(bx - uy * 2)} ${f1(by + ux * 2)}L${f1(bx + uy * 2)} ${f1(by - ux * 2)}Z`}
      />
    </g>
  );
}

export function WireInside({ setup: s, lines, reads, words, label }: WireInsideProps) {
  const half = s.gap * 5;
  const [deep, high, long] = [POLES.depth * 10, POLES.height * 10, POLES.length * 10];
  const pole = (side: number) => (side < 0 !== s.swapped ? "N" : "S");
  const turn = (s.angle * Math.PI) / 180;
  const push = Math.sign(s.force) * Math.min(27, 6 + Math.abs(s.force) * 0.9);
  const w = s.wire * 5;
  // From above, x on the bench comes toward the viewer: down the page.
  const [ax, ay] = [w * Math.cos(turn), w * Math.sin(turn)];
  const way = Math.sign(s.current);
  const field = s.swapped ? -1 : 1;
  const arc = 13;
  return (
    <div className="fw-in">
      <span className="fw-in-title">
        {words.title}
        <span className="fw-in-reads">{reads}</span>
      </span>
      <svg viewBox="-62 -36 124 186" role="img" aria-label={label}>
        <g>
          <path className="fw-lines" d={lines} />
          {[-1, 1].map((side) => (
            <g key={side}>
              <rect
                className="fw-magnet"
                data-pole={pole(side)}
                x={side < 0 ? -half - deep : half}
                y={-high / 2}
                width={deep}
                height={high}
              />
              <text className="fw-letter-in" x={side * (half + deep / 2)} y="2.6">
                {pole(side)}
              </text>
            </g>
          ))}
          <Arrow x0={0} y0={0} x1={0} y1={-push * Number(s.force !== 0)} kind="force" />
          {s.force !== 0 && (
            <text className="fw-name" data-kind="force" x="4" y={f1(-push * 0.8 + 2)} data-start="">
              {words.force}
            </text>
          )}
          <circle className="fw-wire" r="3.2" />
          {way > 0 && <circle className="fw-dot" r="1.1" />}
          {way < 0 && <path className="fw-cross" d="M-2 -2L2 2M-2 2L2 -2" />}
          <text className="fw-small" x="0" y={high / 2 + 11}>
            {words.end}
          </text>
        </g>
        <g transform="translate(0 88)">
          {[-1, 1].map((side) => (
            <rect
              key={side}
              className="fw-magnet"
              data-pole={pole(side)}
              x={side < 0 ? -half - deep : half}
              y={-long / 2}
              width={deep}
              height={long}
            />
          ))}
          {[-20, 0, 20].map((y) => (
            <Arrow
              key={y}
              x0={-field * (half - 2)}
              y0={y}
              x1={field * (half - 2)}
              y1={y}
              kind="field"
            />
          ))}
          <path className="fw-conductor" d={`M${f1(-ax)} ${f1(-ay)}L${f1(ax)} ${f1(ay)}`} />
          <Arrow
            x0={-ax * 0.4 * way}
            y0={-ay * 0.4 * way}
            x1={ax * 0.62 * way}
            y1={ay * 0.62 * way}
            kind="current"
          />
          {s.angle > 4 && s.angle < 90 && (
            <path
              className="fw-arc"
              d={`M${arc} 0A${arc} ${arc} 0 0 1 ${f1(arc * Math.cos(turn))} ${f1(arc * Math.sin(turn))}`}
            />
          )}
          <text className="fw-small" x="0" y={Math.max(long / 2, ay) + 9}>
            {words.above}
          </text>
        </g>
      </svg>
      <ul className="fw-key">
        <li data-kind="field">{words.field}</li>
        <li data-kind="current">{words.current}</li>
        <li data-kind="force">{words.force}</li>
      </ul>
    </div>
  );
}
