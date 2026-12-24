"use client";

/**
 * Lamps in series and parallel, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/lamps/build.mjs, answering the model in @pa/physics. The static parts are the audited
 * drawing (art.ts); this layer puts in the cells and lamps there are, joins them with wires, lifts
 * out a lamp that is unscrewed, and draws the filaments' glow and the meters' numbers.
 *
 * It is controlled: the screen owns the circuit, and this reports what the visitor does to the
 * drawing (presses a lamp, or the keys).
 */
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import type { LampJoin } from "@pa/physics";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { LAMPS_LAYOUT as L, LAMPS_SVG, OPEN_LEVER } from "./art";
import { glowColour, seen } from "./glow";

export interface LampsSetup {
  readonly cells: number;
  readonly lamps: number;
  readonly join: LampJoin;
  /** The switch is open. */
  readonly open: boolean;
  /** Lamps unscrewed, from 0. */
  readonly out: readonly number[];
}

export interface LampsFigureProps {
  readonly setup: LampsSetup;
  /** Each lamp's light, as a share of its full light, and its filament's temperature, K. */
  readonly glow: readonly { readonly light: number; readonly temperature: number }[];
  /** What the voltmeter is clipped across. */
  readonly probe: "lamp" | "battery";
  /** What the meters show: the battery's current, A, and the volts across that. */
  readonly amps: number;
  readonly volts: number;
  readonly layers: { readonly voltmeter: boolean; readonly labels: boolean };
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly valueText: string;
  readonly onCells: (cells: number) => void;
  /** A lamp pressed, or Space for the first: unscrew it, or put it back. Enter works the switch. */
  readonly onLamp: (index: number) => void;
  readonly onSwitch: () => void;
}

/** What the bench holds. */
export const LAMPS_BENCH = { cells: L.cellEnds.length, lamps: L.lamps.length } as const;

const P = L.P as unknown as Projection;
type Spot = readonly [u: number, x: number, z: number];
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const f1 = (v: number) => v.toFixed(1);
/** A wire lies on the worktop at half its own thickness. */
const FLOOR = 1.3;

/** A wire through places, its corners rounded. */
function wire(spots: readonly Spot[], bend = 9): string {
  let d = `M${at(spots[0]!).map(f1).join(" ")}`;
  for (let i = 1; i < spots.length; i++) {
    const [a, b, c] = [spots[i - 1]!, spots[i]!, spots[i + 1]];
    if (!c) {
      d += `L${at(b).map(f1).join(" ")}`;
      continue;
    }
    const toward = (p: Spot, q: Spot): Spot => {
      const far = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      const s = Math.min(bend / far, 0.5);
      return [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s];
    };
    d += `L${at(toward(b, a)).map(f1).join(" ")}Q${at(b).map(f1).join(" ")} ${at(toward(b, c)).map(f1).join(" ")}`;
  }
  return d;
}
const lead = (d: string, red = false) =>
  `<path class="lp-wire"${red ? " data-red" : ""} d="${d}"/><path class="lp-shine" d="${d}"/>`;

const X = L.lampX;
const post = (i: number, side: -1 | 1): Spot => [
  L.lamps[i]! + side * L.terminal,
  X,
  L.terminalZ + 1,
];
/** The last bit of a wire, up over the edge of what its terminal stands on. */
const hook = (from: Spot, to: Spot, red = false) => lead(wire([from, to]), red);

/** The wires, as they are joined: those on the worktop, and their ends up at the terminals. */
function wires(s: LampsSetup): { floor: string; hooks: string } {
  const [plus, minus] = [L.battery.plus, L.battery.minus];
  const [into, away] = L.ammeter as readonly [Spot, Spot];
  const back = L.ammeterBack - 2;
  const n = s.lamps;
  const [left, right] = [plus[0] - 20, minus[0] + 24];
  const [front, rear] = [X + 32, X - 38];
  let [floor, hooks] = ["", ""];
  /** To a lamp's terminal from its side, from in front, or from behind. */
  const side = (i: number, w: -1 | 1): Spot => [L.lamps[i]! + w * 24, X, FLOOR];
  const reach = (i: number, w: -1 | 1) => {
    hooks += hook(side(i, w), post(i, w), i === 0 && w < 0);
    return side(i, w);
  };
  const across = (i: number, w: -1 | 1, red = false): Spot => {
    const edge: Spot = [L.lamps[i]! + w * L.terminal, X + (w < 0 ? 13 : -13), FLOOR];
    hooks += hook(edge, post(i, w), red);
    return edge;
  };
  /** A join wherever three wires meet. */
  const join = (spot: Spot) => {
    const [x, y] = at(spot);
    floor += `<circle class="lp-join" cx="${f1(x)}" cy="${f1(y)}" r="3"/>`;
  };
  const row = (i: number) => (floor += lead(wire([reach(i, 1), reach(i + 1, -1)])));
  /** Behind the lamps, a rail their right ends meet, and on to the ammeter. */
  const gather = (is: readonly number[]) => {
    const [first, ...others] = is.map((i): Spot => [post(i, 1)[0], rear, FLOOR]);
    floor += lead(
      wire([across(is[0]!, 1), first!, [into[0], rear, FLOOR], [into[0], back, FLOOR]]),
    );
    others.forEach((spot, k) => {
      floor += lead(wire([across(is[k + 1]!, 1), spot]));
      join(spot);
    });
  };

  // From the battery's plus to the switch, and from its other side on.
  const sw = L.switch;
  const [from, onward]: Spot[] = [
    [left, sw.from - 3, FLOOR],
    [left, sw.to + 3, FLOOR],
  ];
  floor += lead(wire([plus, [left, plus[1], FLOOR], from!]), true);
  hooks += hook(from!, sw.in as Spot, true) + hook(sw.out as Spot, onward!, true);

  if (s.join === "parallel" && n > 1) {
    // Two rails: one in front that every lamp's left end meets, one behind for the right ends.
    const last = n - 1;
    const end: Spot = [post(last, -1)[0], front, FLOOR];
    floor += lead(wire([onward!, [left, front, FLOOR], end, across(last, -1, true)]), true);
    for (let i = 0; i < last; i++) {
      const spot: Spot = [post(i, -1)[0], front, FLOOR];
      floor += lead(wire([spot, across(i, -1, true)]), true);
      join(spot);
    }
    gather(Array.from({ length: n }, (_, i) => i));
  } else if (s.join === "then") {
    // Through the first, then from one end of the second round in front to the third.
    floor += lead(wire([onward!, [left, X, FLOOR], reach(0, -1)]), true);
    row(0);
    floor += lead(
      wire([
        across(1, -1),
        [post(1, -1)[0], front, FLOOR],
        [post(2, -1)[0], front, FLOOR],
        across(2, -1),
      ]),
    );
    gather([1, 2]);
  } else if (s.join === "beside") {
    // The first and second in a row, and the third on a wire of its own from the plus.
    const spot: Spot = [left, X, FLOOR];
    const end: Spot = [post(2, -1)[0], front, FLOOR];
    floor += lead(wire([onward!, [left, front, FLOOR], end, across(2, -1, true)]), true);
    floor += lead(wire([spot, reach(0, -1)]), true);
    join(spot);
    row(0);
    gather([1, 2]);
  } else {
    // One loop: round to the first lamp, through each in turn, and on to the ammeter.
    floor += lead(wire([onward!, [left, X, FLOOR], reach(0, -1)]), true);
    for (let i = 1; i < n; i++) row(i - 1);
    const turn = into[0] - 21;
    floor += lead(
      wire([
        reach(n - 1, 1),
        [turn, X, FLOOR],
        [turn, X - 24, FLOOR],
        [into[0], X - 24, FLOOR],
        [into[0], back, FLOOR],
      ]),
    );
  }
  hooks += hook([into[0], back, L.ammeterTop], into);
  hooks += hook([away[0], back, L.ammeterTop], away);
  floor += lead(
    wire([[away[0], back, FLOOR], [away[0], minus[1], FLOOR], [right - 8, minus[1], FLOOR], minus]),
  );
  return { floor, hooks };
}

/** The filament, a coil between its two supports, in the middle of the glass. */
function filament(i: number, up: number): { coil: string; legs: string; middle: Flat } {
  const middle = at([L.lamps[i]!, X, L.filament + up]);
  const foot = at([L.lamps[i]!, X, L.filament - 9 + up]);
  const [x, y] = middle;
  const w = 6.5;
  let coil = `M${f1(x - w)} ${f1(y)}`;
  for (let j = 0; j < 7; j++) coil += `q${f1(w / 7)} ${j % 2 ? 4.4 : -4.4} ${f1((2 * w) / 7)} 0`;
  const legs = `M${f1(x - 2)} ${f1(foot[1])}L${f1(x - w)} ${f1(y)}M${f1(x + 2)} ${f1(foot[1])}L${f1(x + w)} ${f1(y)}`;
  return { coil, legs, middle };
}

/** The switch's lever as the drawing has it, closed; read from it the first time. */
let closedLever: string | undefined;

/** Everything that changes, drawn into the figure. */
function draw(svg: SVGSVGElement, p: LampsFigureProps) {
  const { setup: s } = p;
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-${name}]`)!;
  for (const el of svg.querySelectorAll<SVGGElement>("[data-slot]")) {
    if (el.dataset.slot === "lever") {
      closedLever ??= el.innerHTML;
      if (el.hasAttribute("data-open") !== s.open) el.innerHTML = s.open ? OPEN_LEVER : closedLever;
      el.toggleAttribute("data-open", s.open);
      continue;
    }
    const [what, n] = el.dataset.slot!.split("-");
    const i = Number(n);
    el.style.display = i < (what === "cell" ? s.cells : s.lamps) ? "" : "none";
    if (what === "bulb") {
      const [a, b] = [at([0, 0, 0]), at([0, 0, L.lift])];
      if (s.out.includes(i)) el.setAttribute("transform", `translate(0 ${f1(b[1] - a[1])})`);
      else el.removeAttribute("transform");
    }
  }
  const { floor, hooks } = wires(s);
  const onBattery = p.layers.voltmeter && p.probe === "battery";
  // From the battery's minus the voltmeter's black lead runs between the battery and the lamps.
  const [vu, vx] = L.voltmeter[1] as Spot;
  const lane: Spot[] = [
    L.battery.minus as Spot,
    [L.battery.minus[0], -36, FLOOR],
    [-116, -36, FLOOR],
    [-116, vx - 13, FLOOR],
    [vu, vx - 13, FLOOR],
  ];
  q("wires").innerHTML =
    floor + (onBattery ? `<path class="lp-wire" data-thin d="${wire(lane)}"/>` : "");
  q("hooks").innerHTML = hooks;
  // With fewer cells a wire bridges the empty places in the holder.
  const end = L.cellEnds[s.cells - 1]!;
  const [, bx] = L.battery.minus;
  q("jumper").innerHTML =
    s.cells < L.cellEnds.length
      ? lead(
          wire([
            [end, bx, L.cellZ],
            [L.battery.minus[0] - 4, bx, L.cellZ],
          ]),
        )
      : "";

  // An empty holder is open at the top.
  const [mouth, wide] = [at([0, 0, 0]), at([5.4, 0, 0])];
  const r = Math.hypot(wide[0] - mouth[0], wide[1] - mouth[1]);
  q("holes").innerHTML = s.out
    .map((i) => {
      const [x, y] = at([L.lamps[i]!, X, L.socket]);
      return `<ellipse class="lp-hole" cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r)}" ry="${f1(r * Math.sin((L.P.elevation * Math.PI) / 180))}"/>`;
    })
    .join("");

  let glow = "";
  for (let i = 0; i < s.lamps; i++) {
    const up = s.out.includes(i) ? L.lift : 0;
    const { coil, legs, middle } = filament(i, up);
    const g = p.glow[i]!;
    const bright = up ? 0 : seen(g.light);
    const colour = glowColour(g.temperature);
    if (bright > 0.02) {
      const id = `lp-halo-${i}`;
      glow +=
        `<radialGradient id="${id}"><stop offset="0" stop-color="${colour}" stop-opacity="${f1(0.95 * bright)}"/><stop offset=".22" stop-color="${colour}" stop-opacity="${(0.5 * bright).toFixed(2)}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>` +
        `<circle cx="${f1(middle[0])}" cy="${f1(middle[1])}" r="${f1(16 + 46 * bright)}" fill="url(#${id})"/>`;
    }
    glow +=
      `<path class="lp-legs" d="${legs}"/><path class="lp-coil" d="${coil}"/>` +
      `<path class="lp-coil" data-lamp="${i}" data-bright="${bright.toFixed(2)}" style="stroke:${colour};opacity:${Math.min(1, bright * 1.6).toFixed(2)}" d="${coil}"/>`;
  }
  q("glow").innerHTML = glow;

  const volts = q("volts");
  volts.style.display = p.layers.voltmeter ? "" : "none";
  // Its two leads, from the first lamp's terminals over the front wire to its own.
  q("leads").innerHTML = ([0, 1] as const)
    .map((k) => {
      if (onBattery && k)
        return `<path class="lp-wire" data-thin d="${wire([lane.at(-1)!, L.voltmeter[1] as Spot])}"/>`;
      const from = onBattery ? (L.battery.plus as Spot) : post(0, k ? 1 : -1);
      const to = L.voltmeter[k] as Spot;
      const [a, b] = [at([from[0], from[1], from[2] + 4]), at(to)];
      const lift = 26;
      const d = `M${f1(a[0])} ${f1(a[1])}C${f1(a[0] - 6)} ${f1(a[1] - lift * 0.3)} ${f1(b[0] + 6)} ${f1(b[1] - lift)} ${f1(b[0])} ${f1(b[1])}`;
      return `<path class="lp-wire" data-thin${k ? "" : " data-red"} d="${d}"/>`;
    })
    .join("");
  const digits = (name: string, text: string) => {
    svg.querySelector(`[data-digits="${name}"]`)!.textContent = text;
  };
  digits("ammeter", `${(p.amps * 1e3).toFixed(0)} mA`);
  digits("voltmeter", `${p.volts.toFixed(2)} V`);

  let over = "";
  if (p.layers.labels)
    for (const [group, letter] of Object.entries(p.letters)) {
      const anchor = (L.anchors as Record<string, Spot>)[group];
      if (!anchor || (group === "voltmeter" && !p.layers.voltmeter)) continue;
      const [ax, ay] = at(anchor);
      const ty = ay - 24;
      over += `${`<path class="iso-line" data-tone="mid" d="${pathOf([
        [ax, ay],
        [ax, ty + 6],
      ])}"/>`}<rect class="lp-letter-box" x="${f1(ax - 6)}" y="${f1(ty - 6)}" width="12" height="12"/><text class="lp-letter" x="${f1(ax)}" y="${f1(ty + 3.5)}">${letter}</text>`;
    }
  q("over").innerHTML = over;
}

export function LampsFigure(props: LampsFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const { setup, pick, onCells, onLamp, onSwitch } = props;

  useLayoutEffect(() => {
    const host = stage.current;
    if (!host) return;
    // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline
    // once. It is generated by build.mjs from the kit (no user input reaches it).
    let svg = host.querySelector("svg");
    if (!svg) {
      host.innerHTML = LAMPS_SVG;
      svg = host.querySelector("svg")!;
      const over = document.createElementNS("http://www.w3.org/2000/svg", "g");
      over.setAttribute("data-over", "");
      over.setAttribute("aria-hidden", "true");
      svg.appendChild(over);
    }
    draw(svg, props);
  });

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return;
    svg.toggleAttribute("data-pick", pick !== null);
    for (const el of svg.querySelectorAll<SVGGElement>(".lp-part"))
      el.toggleAttribute("data-picked", el.dataset.piece === pick);
  }, [pick]);

  /** What is under a press: the switch, or the nearest lamp, if the press is on one. */
  const under = (clientX: number, clientY: number): number | "switch" | undefined => {
    const b = stage.current!.getBoundingClientRect();
    const scale = L.width / (b.width || 1);
    const [x, y] = [(clientX - b.left) * scale, (clientY - b.top) * scale];
    const [sx, sy] = at([L.switch.in[0], (L.switch.from + L.switch.to) / 2, 10]);
    if (Math.hypot(sx - x, sy - y) < 34) return "switch";
    const far = Array.from({ length: setup.lamps }, (_, i) => {
      const [lx, ly] = at([L.lamps[i]!, X, L.filament - 6]);
      return Math.hypot(lx - x, (ly - y) * 0.7);
    });
    const near = Math.min(...far);
    return near < 44 ? far.indexOf(near) : undefined;
  };
  return (
    <div
      ref={stage}
      className="iso-stage lp-stage"
      tabIndex={0}
      role="slider"
      aria-label={props.label}
      aria-valuemin={1}
      aria-valuemax={LAMPS_BENCH.cells}
      aria-valuenow={setup.cells}
      aria-valuetext={props.valueText}
      onClick={(e) => {
        const what = under(e.clientX, e.clientY);
        if (what === "switch") onSwitch();
        else if (what !== undefined) onLamp(what);
      }}
      onKeyDown={(e) => {
        const set = (n: number) => onCells(Math.min(LAMPS_BENCH.cells, Math.max(1, n)));
        if (e.key === "ArrowRight" || e.key === "ArrowUp") set(setup.cells + 1);
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(setup.cells - 1);
        else if (e.key === "Home") set(1);
        else if (e.key === "End") set(LAMPS_BENCH.cells);
        else if (e.key === " ") onLamp(0);
        else if (e.key === "Enter") onSwitch();
        else return;
        e.preventDefault();
      }}
      // Sized from the start, so nothing moves when the drawing is put in.
      style={
        { aspectRatio: `${L.width} / ${L.height}`, "--iso-ar": L.width / L.height } as CSSProperties
      }
    />
  );
}
