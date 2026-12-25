"use client";

/**
 * The same circuit as it would be drawn: exam symbols on the board's own grid, with the charge moving
 * through it. A gap is pressed here as it is on the bench, and the voltmeter's two ends are dragged from
 * post to post.
 */
import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";

import { COLS, GAPS, placeOf, ROWS, type Gap, type Piece, type Post } from "./places";

export interface CircuitDiagramWords {
  readonly title: string;
  readonly coin: string;
  readonly plastic: string;
}

export interface CircuitDiagramProps {
  readonly pieces: readonly Piece[];
  readonly pick: Gap | null;
  readonly holding: boolean;
  readonly probes: readonly [Post, Post] | null;
  readonly volts: string;
  /** The volts at each post that has any, in words; empty while they are not asked for. */
  readonly posts: ReadonlyMap<Post, string>;
  /** Moving charge: off, the way current is drawn, or as electrons, which go the other way. */
  readonly charge: "none" | "current" | "electrons";
  readonly paused: boolean;
  readonly still: boolean;
  readonly words: CircuitDiagramWords;
  /** The whole circuit in words, for a screen reader. */
  readonly label: string;
  readonly onPress: (gap: Gap) => void;
  readonly onProbes: (probes: readonly [Post, Post]) => void;
}

const D = 100;
const spot = (post: Post): [number, number] => [Number(post[0]) * D, Number(post[1]) * D];

/** A wire from one place along the part to another. */
const Wire = ({ from, to }: { from: number; to: number }) => (
  <path className="cb-line" d={`M${from} 0H${to}`} />
);
/** How far from the part's middle its own symbol reaches: the wires on either side stop there. */
const HALF: Readonly<Record<Piece["kind"], number>> = {
  cell: 5,
  link: 0,
  lamp: 16,
  switch: 17,
  resistor: 22,
  variable: 22,
  ammeter: 16,
  fuse: 22,
  test: 18,
};

/** A part's symbol, drawn along x about the middle of its gap. */
function Symbol({ p }: { p: Piece }) {
  const box = <rect className="cb-shape" x="-22" y="-8" width="44" height="16" />;
  switch (p.kind) {
    case "link":
      return null;
    case "cell": {
      const s = p.turned ? -1 : 1;
      return (
        <>
          <path className="cb-line" d={`M${-5 * s} -17V17`} />
          <path className="cb-line" data-thick="" d={`M${5 * s} -8V8`} />
        </>
      );
    }
    case "lamp":
      return (
        <>
          <circle className="cb-shape" r="16" />
          <path className="cb-line" d="M-11.3 -11.3L11.3 11.3M-11.3 11.3L11.3 -11.3" />
        </>
      );
    case "switch":
      return (
        <>
          <path className="cb-line" d={`M-17 0L${p.open ? "13 -19" : "17 0"}`} />
          <circle className="cb-shape" cx="-17" r="3.4" />
          <circle className="cb-shape" cx="17" r="3.4" />
        </>
      );
    case "ammeter":
      return <circle className="cb-shape" r="16" />;
    case "fuse":
      return (
        <>
          {box}
          {p.blown ? (
            <path className="cb-line" data-melted="" d="M-22 0H-7M7 0H22M-5 -5L5 5M5 -5L-5 5" />
          ) : (
            <Wire from={-22} to={22} />
          )}
        </>
      );
    case "test":
      return p.holds === "coin" ? (
        <circle className="cb-shape" data-holds="coin" r="18" />
      ) : (
        <rect className="cb-shape" data-holds="plastic" x="-18" y="-7" width="36" height="14" />
      );
    default:
      return (
        <>
          {box}
          {p.kind === "variable" && (
            <path className="cb-line" d="M-17 19L17 -19M17 -19l-10 3M17 -19l-2 10" />
          )}
        </>
      );
  }
}

/** How far apart the dots are, and how fast they go for a current, a second. */
const APART = 20;
const speed = (amps: number) => Math.sign(amps) * Math.min(150, 12 + Math.abs(amps) * 700);

export function CircuitDiagram(props: CircuitDiagramProps) {
  const { pieces, pick, holding, probes, posts, words, charge, paused, still } = props;
  const svg = useRef<SVGSVGElement>(null);
  const dots = useRef<SVGGElement>(null);
  const gone = useRef(new Map<string, number>());

  // The dots: always as many, and faster for more current. Each keeps its place as the current changes.
  const moving = charge !== "none" && pieces.some((p) => p.amps !== 0);
  useEffect(() => {
    const draw = (seconds: number) => {
      for (const el of dots.current?.children ?? []) {
        const { gap, amps } = (el as SVGPathElement).dataset;
        const way = charge === "electrons" ? -1 : 1;
        const on = (gone.current.get(gap!) ?? 0) + way * speed(Number(amps)) * seconds;
        const kept = ((on % APART) + APART) % APART;
        gone.current.set(gap!, kept);
        (el as SVGPathElement).style.strokeDashoffset = String(APART / 2 - kept);
      }
    };
    draw(0);
    if (!moving || paused || still) return;
    let last = 0;
    let frame = requestAnimationFrame(function tick(now) {
      // A page left and come back to goes on from where it was.
      if (last) draw(Math.min(now - last, 50) / 1000);
      last = now;
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [charge, moving, paused, still]);

  const drag = (k: 0 | 1) => (e: ReactPointerEvent<SVGGElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !svg.current) return;
    const to = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current.getScreenCTM()!.inverse(),
    );
    const near = (v: number, most: number) => Math.max(0, Math.min(most - 1, Math.round(v / D)));
    const post = `${near(to.x, COLS)}${near(to.y, ROWS)}`;
    if (!probes || post === probes[0] || post === probes[1]) return;
    props.onProbes(k === 0 ? [post, probes[1]] : [probes[0], post]);
  };

  const has = new Map(pieces.map((p) => [p.gap, p]));
  const joined = new Map<Post, number>();
  for (const p of pieces) {
    const { a, b } = placeOf(p.gap);
    for (const n of [a, b]) joined.set(n, (joined.get(n) ?? 0) + 1);
  }
  const [red, black] = probes?.map(spot) ?? [];
  // The voltmeter stands clear of what it is across: under a row, or beside a column, on the side that
  // has no part in the way.
  const free = (gap: Gap) => !has.has(gap);
  const between = (from: number, to: number) =>
    Array.from({ length: to - from }, (_, i) => from + i);
  let meter: readonly [number, number] | undefined;
  let before = false;
  if (probes && red && black) {
    const [[c0, r0], [c1, r1]] = probes.map((p) => [Number(p[0]), Number(p[1])]) as [
      [number, number],
      [number, number],
    ];
    if (r0 === r1) {
      const over = between(Math.min(c0, c1), Math.max(c0, c1));
      const clear = (row: number) => over.every((c) => free(`h${c}${row}`));
      const above = r0 > 0 && !clear(r0 + 1) && clear(r0 - 1);
      meter = [(red[0] + black[0]) / 2, red[1] + (above ? -58 : 60)];
    } else {
      const over = between(Math.min(r0, r1), Math.max(r0, r1));
      const clear = (column: number) => over.every((r) => free(`v${column}${r}`));
      const [left, right] = [Math.min(c0, c1), Math.max(c0, c1)];
      // Past the last column there is no room.
      before = left > 0 && (right === COLS - 1 || (!clear(right + 1) && clear(left - 1)));
      meter = [before ? left * D - 62 : right * D + 58, (red[1] + black[1]) / 2];
    }
  }
  return (
    <div className="cb-in">
      <span className="cb-in-title">{words.title}</span>
      <svg ref={svg} viewBox="-58 -34 516 412" role="img" aria-label={props.label}>
        {pieces.map((p) => {
          const { across, a } = placeOf(p.gap);
          const [x, y] = spot(a);
          const half = HALF[p.kind];
          return (
            <g
              key={p.gap}
              transform={`translate(${x + (across ? 50 : 0)} ${y + (across ? 0 : 50)})${across ? "" : " rotate(90)"}`}
            >
              {half ? (
                <>
                  <Wire from={-50} to={-half} />
                  <Wire from={half} to={50} />
                </>
              ) : (
                <Wire from={-50} to={50} />
              )}
            </g>
          );
        })}
        <g ref={dots}>
          {charge !== "none" &&
            pieces.map((p) => {
              if (p.amps === 0) return null;
              const { a, b } = placeOf(p.gap);
              return (
                <path
                  key={p.gap}
                  className="cb-charge"
                  data-electrons={charge === "electrons" ? "" : undefined}
                  data-gap={p.gap}
                  data-amps={p.amps}
                  d={`M${spot(a).join(" ")}L${spot(b).join(" ")}`}
                />
              );
            })}
        </g>
        {pieces.map((p) => {
          const { across, a } = placeOf(p.gap);
          const [x, y] = spot(a);
          const [mx, my] = across ? [x + 50, y] : [x, y + 50];
          const shows = p.kind === "test" ? words[p.holds] : p.shows;
          return (
            <g key={p.gap} data-symbol={p.kind}>
              <g transform={`translate(${mx} ${my})${across ? "" : " rotate(90)"}`}>
                <Symbol p={p} />
              </g>
              {p.kind === "ammeter" && (
                <text className="cb-name" x={mx} y={my + 5}>
                  A
                </text>
              )}
              {shows && (
                <text
                  x={across ? mx : mx + 23}
                  y={across ? my + (p.kind === "cell" ? 36 : 41) : my + 5}
                  data-beside={across ? undefined : ""}
                >
                  {shows}
                </text>
              )}
            </g>
          );
        })}
        {Array.from({ length: COLS * ROWS }, (_, i) => {
          const post = `${i % COLS}${Math.floor(i / COLS)}`;
          const [x, y] = spot(post);
          const n = joined.get(post) ?? 0;
          return (
            <circle
              key={post}
              className="cb-post"
              data-joined={n ? "" : undefined}
              cx={x}
              cy={y}
              r={n > 2 ? 5.5 : 2.5}
            />
          );
        })}
        {[...posts].map(([post, text]) => {
          const [x, y] = spot(post);
          return (
            <text key={post} className="cb-volts" data-post={post} x={x} y={y - 12}>
              {text}
            </text>
          );
        })}
        {GAPS.map((gap) => {
          const { across, a } = placeOf(gap);
          const [x, y] = spot(a);
          const [mx, my] = across ? [x + 50, y] : [x, y + 50];
          const [l, w] = across ? [34, 24] : [24, 34];
          const [ml, mw] = across ? [32, 8] : [8, 32];
          return (
            <g key={gap}>
              <rect
                className="cb-gap"
                data-gap={gap}
                data-part={has.get(gap)?.kind}
                data-picked={pick === gap ? "" : undefined}
                x={mx - l}
                y={my - w}
                width={2 * l}
                height={2 * w}
                onClick={() => props.onPress(gap)}
              />
              {holding && !has.has(gap) && (
                <rect className="cb-mark" x={mx - ml} y={my - mw} width={2 * ml} height={2 * mw} />
              )}
            </g>
          );
        })}
        {probes && red && black && meter && (
          <>
            {[red, black].map(([x, y], k) => (
              <path
                key={k}
                className="cb-probe-lead"
                data-red={k ? undefined : ""}
                d={
                  red[1] === black[1]
                    ? `M${x} ${y}Q${x} ${meter[1]} ${meter[0]} ${meter[1]}`
                    : `M${x} ${y}Q${meter[0]} ${y} ${meter[0]} ${meter[1]}`
                }
              />
            ))}
            <circle className="cb-shape" cx={meter[0]} cy={meter[1]} r="16" />
            <text className="cb-name" x={meter[0]} y={meter[1] + 5}>
              V
            </text>
            <text
              className="cb-reads"
              x={meter[0] + (before ? -22 : 22)}
              y={meter[1] + 5}
              data-beside={before ? "before" : ""}
            >
              {props.volts}
            </text>
            {([0, 1] as const).map((k) => (
              <g
                key={k}
                className="cb-probe"
                data-probe={k}
                data-red={k ? undefined : ""}
                transform={`translate(${spot(probes[k]).join(" ")})`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={drag(k)}
              >
                <circle r="20" fill="transparent" />
                <circle r="8" />
              </g>
            ))}
          </>
        )}
      </svg>
    </div>
  );
}
