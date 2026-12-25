"use client";

/**
 * The circuit bench, live (Simulations, ADR 0049; board design/mockups/redesign/circuit-bench.html):
 * the Anatomy figure from figures/circuit-bench/build.mjs. The board is drawn once; each part on it is
 * its own small drawing, slid to its gap and sorted into painter's order, and only what changes about it
 * (the light, the fuse's wire, a meter's number) is drawn again.
 *
 * It is controlled: the screen owns the circuit, and this reports which gap the visitor presses.
 */
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";

import { glowColour, seen } from "../lamps/glow";
import { iso, translateAlong, type Flat, type Projection } from "../sonometer/project";
import { CIRCUIT_ART as ART } from "./art";
import { COLS, GAPS, gapToward, placeOf, ROWS, type Gap, type Piece, type Post } from "./places";

const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
/** To the right, toward the viewer and up, mm, to the drawing. */
const at = (u: number, x: number, z: number): Flat => iso([x, -u, z], P);
const uOf = (c: number) => (c - (COLS - 1) / 2) * ART.pitch;
const xOf = (r: number) => (r - (ROWS - 1) / 2) * ART.pitch;
const slide = (u: number, x: number) => translateAlong(P, [x, -u, 0]);
const RAD = Math.PI / 180;
/** Nearer the viewer is more, and is painted later. */
const depth = (u: number, x: number) =>
  x * Math.cos(P.azimuth * RAD) - u * Math.sin(P.azimuth * RAD);
const middle = (gap: Gap): [number, number] => {
  const p = placeOf(gap);
  return [
    uOf(p.column) + (p.across ? ART.pitch / 2 : 0),
    xOf(p.row) + (p.across ? 0 : ART.pitch / 2),
  ];
};

export interface CircuitBenchProps {
  readonly pieces: readonly Piece[];
  /** The part picked, and whether a part from the box is waiting to be put down. */
  readonly pick: Gap | null;
  readonly holding: boolean;
  /** Where the voltmeter's red and black ends are, if it is in use, and what it shows. */
  readonly probes: readonly [Post, Post] | null;
  readonly volts: string;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly group: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** A gap in words, with what is in it. */
  readonly words: (gap: Gap) => string;
  readonly onPress: (gap: Gap) => void;
  /** Take the part off, from the keys. */
  readonly onRemove: (gap: Gap) => void;
}

/** Which of the drawings a part is. */
const drawingOf = (p: Piece): string => {
  const way = p.gap[0] as "h" | "v";
  const kind =
    p.kind === "cell"
      ? p.turned
        ? "cellTurned"
        : "cell"
      : p.kind === "switch"
        ? p.open
          ? "switchOpen"
          : "switchClosed"
        : p.kind === "test"
          ? p.holds
          : p.kind;
  return ART.parts[kind][way];
};
/** The coloured bands of a resistor: two figures, and how many noughts come after them. */
export function bandsOf(ohms: number | undefined): CSSProperties {
  if (ohms === undefined) return {};
  const zeros = Math.max(0, Math.floor(Math.log10(ohms)) - 1);
  const two = Math.round(ohms / 10 ** zeros);
  const bands = [Math.floor(two / 10), two % 10, zeros];
  return Object.fromEntries(bands.map((n, i) => [`--cb-band-${i}`, `var(--cb-is-${n})`]));
}

/** What about a part changes while it stays where it is. */
function over(p: Piece, id: string): string {
  if (p.kind === "lamp") {
    const [x, y] = at(0, 0, ART.z.filament);
    const bright = p.amps === 0 ? 0 : seen(p.light);
    const colour = glowColour(p.temperature);
    let coil = `M${f1(x - 6)} ${f1(y)}`;
    for (let i = 0; i < 6; i += 1) coil += `q1 ${i % 2 ? 4 : -4} 2 0`;
    const halo =
      bright > 0.02
        ? `<radialGradient id="${id}"><stop offset="0" stop-color="${colour}" stop-opacity="${(0.95 * bright).toFixed(2)}"/><stop offset=".25" stop-color="${colour}" stop-opacity="${(0.5 * bright).toFixed(2)}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(14 + 40 * bright)}" fill="url(#${id})"/>`
        : "";
    return `${halo}<path class="cb-coil" d="${coil}"/><path class="cb-coil" data-bright="${bright.toFixed(2)}" style="stroke:${colour};opacity:${Math.min(1, bright * 1.6).toFixed(2)}" d="${coil}"/>`;
  }
  const along = (a: number, z: number) =>
    (p.gap[0] === "h" ? at(a, 0, z) : at(0, a, z)).map(f1).join(" ");
  if (p.kind === "fuse") {
    const s = (a: number) => along(a, ART.z.fuse);
    return p.blown
      ? `<path class="cb-coil" data-melted="" d="M${s(-10)}L${s(-5)}M${s(6)}L${s(10)}"/>`
      : `<path class="cb-coil" d="M${s(-10)}L${s(10)}"/>`;
  }
  if (p.kind === "variable") {
    const turn = (-140 + ((p.ohms ?? 0) / 200) * 280) * RAD;
    const s = (r: number) =>
      at(r * Math.sin(turn), -r * Math.cos(turn), ART.z.knob)
        .map(f1)
        .join(" ");
    return `<path class="cb-pointer" d="M${s(1)}L${s(6)}"/>`;
  }
  return "";
}

const NS = "http://www.w3.org/2000/svg";
const group = (html: string, u: number, x: number) => {
  const g = document.createElementNS(NS, "g");
  g.innerHTML = html;
  g.setAttribute("transform", slide(u, x));
  return g;
};

interface Standing {
  readonly el: SVGGElement;
  readonly live: SVGGElement;
  drawing: string;
}

/** The parts, each put in its place among the posts, and only what has changed drawn again. */
function stand(
  host: SVGGElement,
  standing: Map<Gap, Standing>,
  pieces: readonly Piece[],
  id: string,
) {
  const now = new Set(pieces.map((p) => p.gap));
  let moved = !host.childElementCount;
  for (const [gap, s] of standing)
    if (!now.has(gap)) {
      s.el.remove();
      standing.delete(gap);
    }
  for (const p of pieces) {
    const drawing = drawingOf(p);
    let s = standing.get(p.gap);
    if (!s || s.drawing !== drawing) {
      s?.el.remove();
      const el = group(drawing, ...middle(p.gap));
      const live = document.createElementNS(NS, "g");
      el.appendChild(live);
      el.setAttribute("class", "cb-part");
      s = { el, live, drawing };
      standing.set(p.gap, s);
      moved = true;
    }
    s.el.dataset.kind = p.kind;
    s.el.dataset.at = p.gap;
    const html = over(p, `${id}-${p.gap}`);
    if (s.live.innerHTML !== html) s.live.innerHTML = html;
    if (p.kind === "resistor") {
      s.el.removeAttribute("style");
      for (const [name, value] of Object.entries(bandsOf(p.ohms)))
        s.el.style.setProperty(name, String(value));
    }
    const digits = s.el.querySelector("[data-digits]");
    if (digits && digits.textContent !== p.shows) digits.textContent = p.shows;
  }
  if (!moved) return;
  if (!host.childElementCount)
    for (let r = 0; r < ROWS; r += 1)
      for (let c = 0; c < COLS; c += 1) {
        const pin = group(ART.stud, uOf(c), xOf(r));
        pin.dataset.depth = String(depth(uOf(c), xOf(r)) + 0.5);
        host.appendChild(pin);
      }
  for (const [gap, s] of standing) s.el.dataset.depth = String(depth(...middle(gap)));
  const all = [
    ...[...host.children].filter((el) => !(el as SVGGElement).dataset.at),
    ...[...standing.values()].map((s) => s.el),
  ] as SVGGElement[];
  all.sort((a, b) => Number(a.dataset.depth) - Number(b.dataset.depth));
  host.append(...all);
}

/** A rectangle on the board over a gap, half `long` along it and half `wide` across. */
const floor = (gap: Gap, long: number, wide: number) => {
  const [u, x] = middle(gap);
  const [l, w] = placeOf(gap).across ? [long, wide] : [wide, long];
  return `M${[
    [-l, -w],
    [l, -w],
    [l, w],
    [-l, w],
  ]
    .map(([a, b]) =>
      at(u + a!, x + b!, ART.top)
        .map(f1)
        .join(" "),
    )
    .join("L")}Z`;
};
const FLOORS = new Map(GAPS.map((g) => [g, { press: floor(g, 25, 18), mark: floor(g, 20, 6) }]));

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
};

/** Room over the board for a lamp in the last row, and under it. */
const VIEW = `0 -16 ${ART.width} ${ART.height + 24}`;
const RATIO = ART.width / (ART.height + 24);
const BOARD = { __html: ART.board };
const METER = { __html: ART.voltmeter };
const never = () => () => {};

export function CircuitBench(props: CircuitBenchProps) {
  const { pieces, probes, volts, pick, holding, words, onPress, onRemove } = props;
  const host = useRef<SVGGElement>(null);
  const meter = useRef<SVGGElement>(null);
  const standing = useRef(new Map<Gap, Standing>());
  const id = useId().replace(/:/g, "");
  // One stop for the Tab key; the arrow keys go from gap to gap.
  const [stop, setStop] = useState<Gap>("h12");
  const gaps = useRef<SVGGElement>(null);

  // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline once.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

  useLayoutEffect(() => {
    if (host.current) stand(host.current, standing.current, pieces, id);
  }, [pieces, id, drawn]);
  useLayoutEffect(() => {
    const text = meter.current?.querySelector("[data-volts]");
    if (text) text.textContent = probes ? volts : "";
  }, [probes, volts, drawn]);

  const leads = useMemo(
    () =>
      probes?.map((post, k) => {
        const [ax, ay] = at(ART.volt.posts[k]!, ART.volt.x, ART.volt.z);
        const [bx, by] = at(uOf(Number(post[0])), xOf(Number(post[1])), ART.post + 6);
        return `M${f1(ax)} ${f1(ay)}C${f1(ax - 10)} ${f1(ay - 60)} ${f1(bx + 30)} ${f1(by - 46)} ${f1(bx)} ${f1(by)}`;
      }),
    [probes],
  );
  const has = new Map(pieces.map((p) => [p.gap, p]));
  const tags = props.labels
    ? Object.entries(props.letters).flatMap(([kind, letter]) => {
        const of = pieces.find((p) => p.kind === kind);
        const spot = of
          ? at(...middle(of.gap), kind === "lamp" ? 40 : 26)
          : kind === "voltmeter"
            ? at(ART.volt.posts[1]! + 8, ART.volt.x + 40, 16)
            : undefined;
        return spot ? [{ kind, letter, x: f1(spot[0]), y: f1(spot[1] - 19) }] : [];
      })
    : [];
  return (
    <div
      className="iso-stage cb-stage"
      data-pick={props.group ?? undefined}
      style={{ aspectRatio: String(RATIO), "--iso-ar": RATIO } as CSSProperties}
    >
      {drawn && (
        <svg className="iso-svg cb-svg" viewBox={VIEW} role="group" aria-label={props.label}>
          <g dangerouslySetInnerHTML={BOARD} />
          <g ref={host} />
          <g className="cb-part" data-kind="voltmeter">
            <g ref={meter} dangerouslySetInnerHTML={METER} />
            {leads?.map((d, k) => (
              <g key={k}>
                <path className="cb-lead" data-red={k ? undefined : ""} d={d} />
                <path className="cb-shine" d={d} />
              </g>
            ))}
          </g>
          <g aria-hidden>
            {tags.map((tag) => (
              <g key={tag.kind}>
                <path className="iso-line" data-tone="hi" d={`M${tag.x} ${tag.y + 9}v9`} />
                <rect
                  className="cb-letter-box"
                  x={tag.x - 10}
                  y={tag.y - 10}
                  width="20"
                  height="20"
                />
                <text className="cb-letter" x={tag.x} y={tag.y + 5}>
                  {tag.letter}
                </text>
              </g>
            ))}
          </g>
          <g
            ref={gaps}
            onKeyDown={(e) => {
              const gap = (e.target as SVGElement).dataset.gap;
              if (!gap) return;
              const way = ARROWS[e.key];
              if (way) {
                const next = gapToward(gap, way);
                setStop(next);
                gaps.current?.querySelector<SVGElement>(`[data-gap="${next}"]`)?.focus();
              } else if (e.key === "Enter" || e.key === " ") onPress(gap);
              else if (e.key === "Delete" || e.key === "Backspace") onRemove(gap);
              else return;
              e.preventDefault();
            }}
          >
            {GAPS.map((gap) => (
              <g key={gap}>
                <path
                  className="cb-gap"
                  data-gap={gap}
                  data-part={has.get(gap)?.kind}
                  data-picked={pick === gap ? "" : undefined}
                  d={FLOORS.get(gap)!.press}
                  role="button"
                  tabIndex={gap === stop ? 0 : -1}
                  aria-label={words(gap)}
                  aria-pressed={has.has(gap) ? pick === gap : undefined}
                  onFocus={() => setStop(gap)}
                  onClick={() => onPress(gap)}
                />
                {holding && !has.has(gap) && (
                  <path className="cb-mark" d={FLOORS.get(gap)!.mark} aria-hidden />
                )}
              </g>
            ))}
          </g>
        </svg>
      )}
    </div>
  );
}

/** A part's own small picture, for the box. */
export function PartPicture({ kind }: { kind: Piece["kind"] }) {
  const [x, y] = at(0, 0, 14);
  const piece = {
    gap: "h00",
    kind,
    turned: false,
    open: false,
    holds: "coin",
  } as unknown as Piece;
  return (
    <svg
      className="iso-svg cb-picture"
      viewBox={`${f1(x - 58)} ${f1(y - 44)} 116 74`}
      aria-hidden
      style={kind === "resistor" ? bandsOf(100) : undefined}
      dangerouslySetInnerHTML={{ __html: drawingOf(piece) }}
    />
  );
}
