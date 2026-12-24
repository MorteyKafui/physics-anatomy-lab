"use client";

/**
 * The sonometer, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/sonometer/build.mjs, made to move by the model in @pa/physics. The static parts are the
 * audited drawing (art.ts); this layer draws the parts that change, every frame, straight into it:
 * the vibrating span, the lead to the pulley, the movable bridge, the fork's tines, the rider, the
 * slotted masses, and the layers that show the hidden physics.
 *
 * It is controlled: the screen owns the load, wire, length and fork, and this layer reports what
 * the visitor does to the drawing (drags the bridge, presses the keys, strikes the fork).
 */
import {
  antinodePositions,
  drivenDisplacement,
  drivenWire,
  forkAmplitude,
  harmonicFrequency,
  nodePositions,
  pluckedDisplacement,
  pluckedWire,
  pluckMixture,
  riderExcitation,
  riderThrown,
  tensionFromLoad,
  waveSpeed,
  type DrivenSonometer,
  type DrivenWire,
} from "@pa/physics";
import { useEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, translateAlong, type Flat, type Point3, type Projection } from "./project";
import { SONOMETER_LAYOUT as L, SONOMETER_SVG } from "./art";
import { CAN_SVG, GENERATOR_SVG, VIBRATOR_LAYOUT as V, VIBRATOR_SVG } from "./art-vibrator";
import { SONOMETER_SETUP } from "./setup";
import { massStack } from "./stack";

export interface SonometerLayers {
  /** Draw the wire's motion enlarged (else at its real, invisible size). */
  readonly enlarged: boolean;
  /** Mark the nodes and antinodes of the strongest harmonic. */
  readonly nodes: boolean;
  /** Draw the two waves running each way whose sum is the standing wave. */
  readonly travelling: boolean;
  /** Letter each part, as in the legend. */
  readonly labels: boolean;
}

export interface SonometerFigureProps {
  /** Mass per unit length of the wire, kg m⁻¹. */
  readonly mu: number;
  /** Load on the hanger, hanger included, kg. */
  readonly load: number;
  /** Vibrating length the bridge is set to, m. */
  readonly length: number;
  /** The fork's frequency, Hz. */
  readonly fork: number;
  /** A vibrator on the lid, run by a signal generator, in place of the fork: its note, and if it is on. */
  readonly vibrator?: { readonly hertz: number; readonly on: boolean } | undefined;
  /** Where the wire is plucked, as a share of its length from the fixed bridge. The middle if left out. */
  readonly pluckAt?: number;
  /** Mark that place with a plectrum. */
  readonly plectrum?: boolean;
  /** An unmarked can hangs in place of the slotted masses. */
  readonly can?: boolean;
  /** Seconds of the wire's time per real second: 1, 1/100 or 1/1000. */
  readonly rate: number;
  readonly paused: boolean;
  readonly layers: SonometerLayers;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  /** The letter of each legend group, for the labels layer. */
  readonly letters: Readonly<Record<string, string>>;
  /** Goes up by one for each strike of the fork. */
  readonly strikes: number;
  /** Goes up by one for each pluck of the wire. */
  readonly plucks: number;
  /** Draw one still frame, never moving (reduced motion). */
  readonly still: boolean;
  /** What the keys and the pointer do, for a screen reader. */
  readonly label: string;
  readonly onLength: (length: number) => void;
  readonly onStrike: () => void;
  /** The rider was thrown off (true) or put back (false). */
  readonly onRider?: (thrown: boolean) => void;
}

const P = L.P as unknown as Projection;
/** How many of the wire's harmonics answer: a vibrator is taken much higher than any fork. */
const MODES = { fork: 4, vibrator: 12 } as const;
const PLUCKED = 12;
const at3 = (p: Point3): Flat => iso(p, P);
const N = 96;
/** The shortest time between two drawings, ms: about 30 a second. */
const FRAME_MS = 1000 / 30 - 2;
const bridgeAt = (l: number) => L.fixedX + l * L.perM;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const RIDER = { half: 2.4, leg: 3.4, drop: 4.4 };
const LAND_TURN = Math.atan2(RIDER.drop, RIDER.leg);
const FLOOR = L.lid + 0.3 + Math.max(0, RIDER.drop - L.wireR) * 0.55;

interface Rider {
  mode: "seated" | "flying" | "landed";
  x: number;
  z: number;
  y: number;
  vz: number;
  vy: number;
  turn: number;
  spin: number;
}
const seated = (x: number): Rider => ({
  mode: "seated",
  x,
  z: L.wc,
  y: 0,
  vz: 0,
  vy: 0,
  turn: 0,
  spin: 0,
});
const landed = (x: number): Rider => ({
  mode: "landed",
  x,
  z: FLOOR,
  y: 6,
  vz: 0,
  vy: 0,
  turn: LAND_TURN,
  spin: 0,
});

/** A strip of paper folded over the wire: two legs from the fold, turned by `turn` about x. */
function riderLegs(cx: number, cz: number, turn: number, cy = 0) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const rot = ([y, z]: [number, number]): [number, number] => [y * c - z * s, y * s + z * c];
  const leg = (side: number): Point3[] => {
    const a = rot([0, L.wireR]);
    const b = rot([side * RIDER.leg, L.wireR - RIDER.drop]);
    return [
      [cx - RIDER.half, cy + a[0], cz + a[1]],
      [cx + RIDER.half, cy + a[0], cz + a[1]],
      [cx + RIDER.half, cy + b[0], cz + b[1]],
      [cx - RIDER.half, cy + b[0], cz + b[1]],
    ];
  };
  const draw = (pts: Point3[]) => `<path class="sn-paper" d="${pathOf(pts.map(at3), true)}"/>`;
  const near = rot([1, 0])[0] >= 0 ? 1 : -1;
  return {
    back: draw(leg(-near)),
    front:
      draw(leg(near)) +
      `<path class="iso-line" data-tone="hi" d="${pathOf(leg(near).map(at3), true)}${pathOf(leg(-near).map(at3), true)}"/>`,
  };
}

/** The moving state of one figure, kept out of React so a frame costs no render. */
interface Live {
  l: number;
  clock: number;
  struck: number;
  plucked: number;
  shown: number;
  rider: Rider;
  frame: number;
  last: number;
  visible: boolean;
}

export function SonometerFigure(props: SonometerFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const live = useRef<Live>({
    l: props.length,
    clock: 0,
    struck: -1e9,
    plucked: -1e9,
    shown: 0,
    rider: seated(bridgeAt(props.length / 2)),
    frame: 0,
    last: 0,
    visible: false,
  });
  const kick = useRef<() => void>(() => {});

  // ---------- once: find the live parts, then run ----------
  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    // The drawing arrives with this script, not in the page's HTML as well, so the offline pack
    // carries it once. It is generated by build.mjs from the kit (no user input reaches it).
    if (!host.querySelector("svg")) host.innerHTML = SONOMETER_SVG;
    const svg = host.querySelector("svg");
    if (!svg) return;
    const ns = "http://www.w3.org/2000/svg";
    // The parts that move every frame go into a second, small drawing laid exactly over the first,
    // in the same painter's order (nothing still stands in front of them). The big drawing then
    // paints once, and a frame repaints only the small one.
    const top = document.createElementNS(ns, "svg");
    top.setAttribute("class", `${svg.getAttribute("class") ?? ""} sn-live`);
    top.setAttribute("viewBox", svg.getAttribute("viewBox") ?? "");
    top.setAttribute("aria-hidden", "true");
    const topRig = document.createElementNS(ns, "g");
    topRig.setAttribute("class", "sn-rig");
    top.appendChild(topRig);
    const moving = [...svg.querySelectorAll<SVGGElement>(".sn-rig > .it")].filter(
      (it) =>
        it.hasAttribute("data-mover") ||
        it.hasAttribute("data-tine") ||
        it.dataset.part === "rider" ||
        Boolean(it.querySelector('[data-part="span"], [data-part="lead"]')),
    );
    const homes = moving.map((it) => [it, it.parentNode, it.nextSibling] as const);
    for (const it of moving) topRig.appendChild(it);
    host.insertBefore(top, svg.nextSibling);
    const q = <T extends Element>(sel: string) => top.querySelector<T>(sel);
    const span = q<SVGGElement>('[data-part="span"]');
    // The vibrator and the can, each after the last piece of what it takes the place of; shown or
    // hidden below. The weight that shakes is with the moving parts.
    const put = (after: string, html: string, kind: string) => {
      const g = document.createElementNS(ns, "g");
      g.setAttribute("data-swap", kind);
      g.innerHTML = html;
      svg.querySelector(after)?.after(g);
      return g;
    };
    const swaps = [
      put('[data-name="fork.yoke"]', VIBRATOR_SVG, "vibrator"),
      put('[data-name="pad.rubber"]', GENERATOR_SVG, "vibrator"),
      put(`[data-mass="t${L.tenthKg}"]`, CAN_SVG, "can"),
    ];
    const leads = document.createElementNS(ns, "path");
    leads.setAttribute("class", "sn-gen-lead");
    leads.setAttribute(
      "d",
      V.to
        .map((end, i) => {
          const [a, b] = [at3(V.from as unknown as Point3), at3(end as unknown as Point3)];
          const x0 = a[0] + i * 5;
          return `M${x0.toFixed(1)} ${a[1].toFixed(1)}C${(x0 + 8).toFixed(1)} ${(a[1] - 46 - i * 5).toFixed(1)} ${(b[0] - 34).toFixed(1)} ${(b[1] - 26 + i * 4).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
        })
        .join(""),
    );
    swaps[0]!.appendChild(leads);
    // The weight moves at every frame, so it goes with the other moving parts.
    const weight = swaps[0]!.querySelector<SVGGElement>('[data-name="vibrator.weight"]');
    const shaker = document.createElementNS(ns, "g");
    shaker.setAttribute("data-swap", "vibrator");
    if (weight) shaker.appendChild(weight);
    topRig.insertBefore(shaker, topRig.firstChild);
    swaps.push(shaker);
    const lead = q<SVGPathElement>('[data-part="lead"]');
    const riderG = q<SVGGElement>('[data-part="rider"]');
    const movers = [...top.querySelectorAll<SVGGElement>("[data-mover]")];
    const tines = [...top.querySelectorAll<SVGGElement>("[data-tine]")];
    const overlay = document.createElementNS(ns, "g");
    overlay.setAttribute("class", "sn-overlay");
    overlay.setAttribute("aria-hidden", "true");
    top.appendChild(overlay);
    const S = live.current;
    // What each live part last drew, so an unchanged frame touches nothing.
    const drawn: {
      overlay: string;
      rider: string;
      seat: number | undefined;
      steady: string;
      marks: string;
    } = {
      steady: "",
      marks: "",
      overlay: "",
      rider: "",
      seat: undefined,
    };
    const last = new WeakMap<Element, Record<string, string>>();
    const write = (el: Element, name: string, value: string) => {
      const had = last.get(el) ?? {};
      if (had[name] === value) return;
      last.set(el, { ...had, [name]: value });
      el.setAttribute(name, value);
    };
    // The wire's own lines, in the order they are painted. They are kept, and a frame changes only
    // their shapes: put in again as new ones thirty times a second, they took most of a slow phone's
    // time.
    if (span)
      span.innerHTML =
        `<g data-of="back"></g><path data-of="blur" class="sn-blur"/>` +
        `<path data-of="env" class="iso-line sn-env" data-tone="lo"/>` +
        `<path data-of="right" class="iso-line sn-run" data-tone="mid" data-dashed=""/>` +
        `<path data-of="left" class="iso-line sn-run" data-tone="mid" data-dotted=""/>` +
        `<path data-of="wire" class="iso-line sn-wire"/><g data-of="front"></g>`;
    const of = Object.fromEntries(
      [...(span?.children ?? [])].map((el) => [(el as SVGElement).dataset.of, el]),
    ) as Record<"back" | "blur" | "env" | "right" | "left" | "wire" | "front", SVGElement>;
    const shape = (name: keyof typeof of) => (d: string) => {
      write(of[name], "d", d);
      write(of[name], "display", d ? "inline" : "none");
    };
    const line = {
      of,
      blur: shape("blur"),
      env: shape("env"),
      right: shape("right"),
      left: shape("left"),
      wire: shape("wire"),
    };

    const setup = () => {
      const p = latest.current;
      const tension = tensionFromLoad(
        massStack(p.load).load,
        SONOMETER_SETUP.g,
        SONOMETER_SETUP.pulleyLoss,
      );
      const speed = tension === undefined ? undefined : waveSpeed(tension, p.mu);
      return speed ?? 1;
    };
    const note = () => latest.current.vibrator?.hertz ?? latest.current.fork;
    const driven = (length: number, speed: number): DrivenSonometer => ({
      length,
      speed,
      frequency: note(),
      q: SONOMETER_SETUP.q,
      modes: latest.current.vibrator ? MODES.vibrator : MODES.fork,
    });
    const at = () => latest.current.pluckAt ?? 0.5;

    // The wire's places and what moves them, worked out again only when the set-up changes: a frame
    // then costs one cosine and one sine, however many harmonics there are.
    let wireKey = "";
    let drivenNow: DrivenWire | undefined;
    let pluckKey = "";
    let pluckedNow: ((t: number) => number[]) | undefined;
    const placesOf = (l: number) => Array.from({ length: N + 1 }, (_, i) => (l * i) / N);

    const render = () => {
      const p = latest.current;
      const speed = setup();
      const l = S.l;
      const bx = bridgeAt(l);
      const d = driven(l, speed);
      const exag = p.layers.enlarged ? SONOMETER_SETUP.enlarge : 1;
      const toUnits = L.perM * exag;
      const blur = p.rate >= 1 && !p.paused && !p.still;
      const pluckT = S.clock - S.plucked;
      const plucking =
        pluckT >= 0 &&
        pluckT < 40 * (SONOMETER_SETUP.q / (Math.PI * (harmonicFrequency(1, l, speed) ?? 1)));
      const pk = { length: l, speed, q: SONOMETER_SETUP.q, modes: PLUCKED };
      const pull = at();
      const y = (xm: number, t: number) =>
        (drivenDisplacement(d, xm, t, SONOMETER_SETUP.drive) ?? 0) * S.shown +
        (plucking
          ? (pluckedDisplacement(pk, xm, Math.max(0, t - S.plucked), SONOMETER_SETUP.pluck, pull) ??
            0)
          : 0);
      const shares = plucking ? (pluckMixture(pull, PLUCKED) ?? []) : [];
      const pts: Point3[] = [];
      const up: Point3[] = [];
      const down: Point3[] = [];
      const right: Point3[] = [];
      const left: Point3[] = [];
      let peak = 0;
      const key = `${l} ${speed} ${d.frequency} ${d.modes}`;
      if (key !== wireKey) {
        wireKey = key;
        drivenNow = drivenWire(d, placesOf(l), SONOMETER_SETUP.drive);
      }
      if (plucking && `${l} ${speed} ${pull}` !== pluckKey) {
        pluckKey = `${l} ${speed} ${pull}`;
        pluckedNow = pluckedWire(pk, placesOf(l), SONOMETER_SETUP.pluck, pull);
      }
      const shaken = drivenNow?.at(S.clock) ?? [];
      const rung = plucking ? (pluckedNow?.(Math.max(0, pluckT)) ?? []) : [];
      const running = p.layers.travelling ? drivenNow?.waves(S.clock) : undefined;
      // The pluck's own envelope: its modes' amplitudes added, an upper bound.
      const most =
        (2 * SONOMETER_SETUP.pluck * Math.sin(Math.PI * pull)) /
        (Math.PI * Math.PI * pull * (1 - pull));
      const fading = shares.map(
        (share, i) =>
          most *
          share *
          Math.exp((-Math.PI * (((i + 1) * speed) / (2 * l)) * pluckT) / SONOMETER_SETUP.q),
      );
      for (let i = 0; i <= N; i++) {
        const x = L.fixedX + ((bx - L.fixedX) * i) / N;
        const y0 = (shaken[i] ?? 0) * S.shown + (rung[i] ?? 0);
        const ampPluck = fading.reduce(
          (sum, v, n) => sum + v * Math.abs(Math.sin(((n + 1) * Math.PI * i) / N)),
          0,
        );
        const amp = ((drivenNow?.swing[i] ?? 0) * S.shown + ampPluck) * toUnits;
        peak = Math.max(peak, amp);
        pts.push([x, 0, L.wc + (p.still ? 0 : y0 * toUnits)]);
        up.push([x, 0, L.wc + amp]);
        down.push([x, 0, L.wc - amp]);
        if (running) {
          right.push([x, 0, L.wc + (running.right[i] ?? 0) * S.shown * toUnits]);
          left.push([x, 0, L.wc + (running.left[i] ?? 0) * S.shown * toUnits]);
        }
      }
      const wireZ = (x: number) => {
        const xm = (x - L.fixedX) / L.perM;
        return L.wc + (p.still ? 0 : y(xm, S.clock) * toUnits);
      };
      const showEnv = peak > 0.35 && (blur || p.still || p.layers.enlarged);
      const lit = !(blur && peak > 0.35);
      // The outline of the swing, and the marks over it, are the same from frame to frame while it
      // swings steadily.
      const steady = `${wireKey} ${S.shown.toFixed(3)} ${exag} ${blur} ${p.still} ${showEnv}`;
      if (plucking || steady !== drawn.steady) {
        drawn.steady = plucking ? "" : steady;
        line.blur(
          showEnv && (blur || p.still)
            ? pathOf([...up, ...down.slice().reverse()].map(at3), true)
            : "",
        );
        line.env(showEnv ? `${pathOf(up.map(at3))}${pathOf(down.map(at3))}` : "");
      }
      line.right(p.layers.travelling ? pathOf(right.map(at3)) : "");
      line.left(p.layers.travelling ? pathOf(left.map(at3)) : "");
      line.wire(pathOf(pts.map(at3)));
      write(line.of.wire, "data-tone", lit ? "lit" : "faint");
      // The rider: astride the wire, or flying, or on the lid.
      if (S.rider.mode === "seated") {
        // Drawn once where it sits, and carried up and down with the wire.
        if (drawn.seat !== S.rider.x) {
          const legs = riderLegs(S.rider.x, L.wc, 0);
          line.of.back.innerHTML = legs.back;
          line.of.front.innerHTML = legs.front;
          drawn.seat = S.rider.x;
        }
        const carried = translateAlong(P, [0, 0, wireZ(S.rider.x) - L.wc]);
        write(line.of.back, "transform", carried);
        write(line.of.front, "transform", carried);
        if (riderG && drawn.rider) riderG.innerHTML = drawn.rider = "";
      } else {
        if (drawn.seat !== undefined) line.of.back.innerHTML = line.of.front.innerHTML = "";
        drawn.seat = undefined;
        const legs = riderLegs(S.rider.x, S.rider.z, S.rider.turn, S.rider.y);
        const riderHtml = legs.back + legs.front;
        if (riderG && riderHtml !== drawn.rider) riderG.innerHTML = drawn.rider = riderHtml;
      }
      if (lead)
        write(
          lead,
          "d",
          pathOf([[bx, 0, L.wc] as Point3, L.leadEnd as unknown as Point3].map(at3)),
        );
      const shift = translateAlong(P, [bx - L.restX, 0, 0]);
      for (const el of movers) write(el, "transform", shift);
      const wobble = p.still ? 0 : 0.55 * S.shown * Math.cos(2 * Math.PI * p.fork * S.clock);
      // The weight goes up and down with the generator's note, drawn far bigger than it does.
      if (weight && p.vibrator) {
        const up = p.still ? 0 : 1.6 * S.shown * Math.cos(2 * Math.PI * note() * S.clock);
        write(weight, "transform", translateAlong(P, [0, 0, up]));
      }
      if (!p.vibrator)
        tines.forEach((el, i) =>
          write(el, "transform", translateAlong(P, [(i ? 1 : -1) * wobble, 0, 0])),
        );
      // Overlays: nodes and antinodes, then the letters.
      const marks = `${steady} ${p.layers.nodes} ${p.layers.labels} ${p.plectrum} ${pull} ${p.load} ${Boolean(p.vibrator)} ${p.can} ${plucking ? peak.toFixed(1) : ""} ${p.layers.labels ? `${S.rider.x} ${S.rider.y} ${S.rider.z}` : ""}`;
      if (marks === drawn.marks) return { wireZ };
      drawn.marks = marks;
      let over = "";
      if (p.layers.nodes) {
        const f1 = harmonicFrequency(1, l, speed) ?? 1;
        const n =
          plucking && S.shown < 0.05 ? 1 : Math.max(1, Math.min(12, Math.round(note() / f1)));
        const amp = Math.max(peak, 3);
        for (const xm of nodePositions(n, l) ?? []) {
          const [sx, sy] = at3([L.fixedX + xm * L.perM, 0, L.wc]);
          over += `<circle class="sn-node" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="2.2"/>`;
        }
        (antinodePositions(n, l) ?? []).forEach((xm, i) => {
          const x = L.fixedX + xm * L.perM;
          const a = at3([x, 0, L.wc + amp + 2]);
          const b = at3([x, 0, L.wc - amp - 2]);
          over += `<path class="iso-line" data-tone="mid" data-dotted="" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}"/>`;
          if (i === 0)
            over += `<text class="sn-tag" x="${a[0].toFixed(1)}" y="${(a[1] - 3).toFixed(1)}">A</text>`;
        });
        const [nx, ny] = at3([L.fixedX, 0, L.wc]);
        over += `<text class="sn-tag" x="${nx.toFixed(1)}" y="${(ny - 6).toFixed(1)}">N</text>`;
      }
      if (p.plectrum) {
        // A plectrum held over the wire where it will be plucked.
        const [sx, sy] = at3([L.fixedX + pull * (bx - L.fixedX), 0, L.wc]);
        over += `<path class="sn-plectrum" d="M${sx.toFixed(1)} ${(sy - 1.5).toFixed(1)}c-3.4 -4 -6 -8.4 -4.6 -11.4c1.2 -2.4 8 -2.4 9.2 0c1.4 3 -1.2 7.4 -4.6 11.4z"/>`;
      }
      if (p.layers.labels) {
        const fixed = L.anchors as unknown as Record<string, Point3>;
        const { half, tenth } = massStack(p.load);
        const stackTop = L.stackFloor + half * L.massH + tenth * L.tenthH;
        const fork = fixed.fork ?? [0, 0, 0];
        const anchors: Record<string, Point3> = {
          ...fixed,
          // The fork's letter sits halfway up its tines, the hanger's on its top mass.
          fork: p.vibrator ? [V.weight[0], V.weight[1], V.weight[2]] : [fork[0], fork[1], 128],
          hanger: [L.dropX + 10, 0, (p.can ? L.stackFloor + 60 : stackTop) - 2],
          mover: [bx, 0, L.wc + 1],
          wire: [L.fixedX + (bx - L.fixedX) * 0.3, 0, L.wc],
          rider: [S.rider.x, S.rider.y, S.rider.mode === "seated" ? L.wc + 1 : S.rider.z],
        };
        for (const [g, letter] of Object.entries(p.letters)) {
          const point = anchors[g];
          if (!point) continue;
          const [ax, ay] = at3(point);
          const ty = ay - 22;
          over += `<path class="iso-line" data-tone="mid" d="M${ax.toFixed(1)} ${ay.toFixed(1)}L${ax.toFixed(1)} ${(ty + 6).toFixed(1)}"/><rect class="sn-letter-box" x="${(ax - 6).toFixed(1)}" y="${(ty - 6).toFixed(1)}" width="12" height="12"/><text class="sn-letter" x="${ax.toFixed(1)}" y="${(ty + 3.5).toFixed(1)}">${letter}</text>`;
        }
      }
      if (over !== drawn.overlay) overlay.innerHTML = drawn.overlay = over;
      return { wireZ };
    };

    // ---------- the rider ----------
    const throwRider = (z: number) => {
      S.rider = { mode: "flying", x: S.rider.x, z, y: 0, vz: 34, vy: 9, turn: 0, spin: 6.5 };
      latest.current.onRider?.(true);
    };
    const stepRider = (dt: number, wireZ: (x: number) => number) => {
      const r = S.rider;
      if (r.mode === "seated") {
        const s = (r.x - L.fixedX) / (S.l * L.perM);
        if (s <= 0.02 || s >= 0.98) return throwRider(L.wc);
        if (riderThrown(driven(S.l, setup()), s, S.shown)) throwRider(wireZ(r.x));
        return;
      }
      // With the vibrator on all the time nobody strikes anything: the rider is put back once the
      // wire has gone quiet.
      if (r.mode === "landed" && latest.current.vibrator) {
        const quiet = (riderExcitation(driven(S.l, setup()), 0.5, S.shown) ?? 1) < 0.35;
        if (quiet) S.rider = seated(bridgeAt(S.l / 2));
        return;
      }
      if (r.mode !== "flying") return;
      r.vz -= 140 * dt;
      r.z += r.vz * dt;
      r.y += r.vy * dt;
      r.turn += r.spin * dt;
      if (r.vz < 0 && r.z <= FLOOR) {
        r.z = FLOOR;
        r.turn = LAND_TURN + Math.round((r.turn - LAND_TURN) / (2 * Math.PI)) * 2 * Math.PI;
        r.y = Math.min(r.y, L.scaleY - 5);
        r.mode = "landed";
      }
    };

    // ---------- the loop ----------
    const tick = (now: number) => {
      const p = latest.current;
      // Thirty drawings a second: the wire's motion is slowed 100 or 1000 times (or blurred at
      // real time), so more would only take time from the visitor's presses on a slow phone.
      if (S.last && now - S.last < FRAME_MS) {
        S.frame = requestAnimationFrame(tick);
        return;
      }
      const dt = S.last ? Math.min((now - S.last) / 1000, 1 / 15) : 1 / 30;
      S.last = now;
      S.l += (p.length - S.l) * (1 - Math.exp(-dt / 0.28));
      if (Math.abs(p.length - S.l) < 1e-5) S.l = p.length;
      if (!p.paused) S.clock += dt * p.rate;
      const want = p.vibrator
        ? Number(p.vibrator.on)
        : (forkAmplitude(S.clock - S.struck, SONOMETER_SETUP.tau) ?? 0);
      S.shown += (want - S.shown) * (1 - Math.exp(-dt / 0.22));
      const { wireZ } = render();
      if (!p.paused) stepRider(dt, wireZ);
      const speed = setup();
      const pluckT = S.clock - S.plucked;
      const ringing =
        pluckT >= 0 &&
        pluckT < 40 * (SONOMETER_SETUP.q / (Math.PI * (harmonicFrequency(1, S.l, speed) ?? 1)));
      const quiet =
        S.l === p.length &&
        want < 0.002 &&
        S.shown < 0.002 &&
        !ringing &&
        S.rider.mode !== "flying";
      S.frame = S.visible && !quiet && !p.paused ? requestAnimationFrame(tick) : 0;
      if (p.paused && S.visible && S.l !== p.length) S.frame = requestAnimationFrame(tick);
    };
    const run = () => {
      const p = latest.current;
      if (p.still) {
        stillFrame();
        return;
      }
      if (!S.frame && S.visible) {
        S.last = 0;
        S.frame = requestAnimationFrame(tick);
      } else if (!S.visible || p.paused) render();
    };
    const stillFrame = () => {
      // One frame: the bridge where it is set, the standing wave's envelope if the fork has been
      // struck, and the rider already off if it would be thrown.
      const p = latest.current;
      S.l = p.length;
      S.shown = p.vibrator ? Number(p.vibrator.on) : S.struck > -1e8 ? 1 : 0;
      if (p.vibrator && S.rider.mode !== "seated") S.rider = seated(bridgeAt(S.l / 2));
      if (S.shown && S.rider.mode === "seated") {
        const s = (S.rider.x - L.fixedX) / (S.l * L.perM);
        if (riderThrown(driven(S.l, setup()), clamp(s, 0, 1), 1)) {
          S.rider = landed(S.rider.x);
          p.onRider?.(true);
        }
      }
      render();
    };
    kick.current = run;

    const observer = new IntersectionObserver(
      (entries) => {
        S.visible = Boolean(entries.at(-1)?.isIntersecting);
        if (S.visible) run();
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(host);
    render();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(S.frame);
      S.frame = 0;
      overlay.remove();
      for (const g of swaps) g.remove();
      // Put the moving parts back where they were, so a remount starts from the same drawing. Last
      // first: a part's recorded neighbour may be another moving part, which is then already home.
      // A neighbour found anywhere else (the drawing changed) leaves the part at the end instead of
      // throwing, which React's development double mount hit on every visit.
      for (const [it, parent, next] of [...homes].reverse()) {
        if (!parent) continue;
        if (next && next.parentNode === parent) parent.insertBefore(it, next);
        else parent.appendChild(it);
      }
      top.remove();
    };
  }, []);

  // ---------- props that change the drawing ----------
  const { load, fork, mu, length, rate, paused, layers, still, letters } = props;
  const { vibrator, pluckAt, plectrum, can } = props;
  const [hertz, on] = [vibrator?.hertz, vibrator?.on];
  useEffect(
    () => kick.current(),
    [
      load,
      fork,
      mu,
      length,
      rate,
      paused,
      layers,
      still,
      letters,
      hertz,
      on,
      pluckAt,
      plectrum,
      can,
    ],
  );

  // The fork and its pad, or the vibrator and its generator; the masses, or a can over them.
  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    host.toggleAttribute("data-vibrator", hertz !== undefined);
    host.toggleAttribute("data-can", Boolean(can));
    const text = host.querySelector('[data-part="hz-label"] text');
    if (text && hertz !== undefined) text.textContent = on ? `${hertz.toFixed(1)} Hz` : "off";
  }, [hertz, on, can]);

  // A strike reseats the rider in the middle and starts the fork from the pad.
  const strikes = useRef(props.strikes);
  useEffect(() => {
    if (props.strikes === strikes.current) return;
    strikes.current = props.strikes;
    const S = live.current;
    S.struck = S.clock;
    S.rider = seated(bridgeAt(S.l / 2));
    props.onRider?.(false);
    kick.current();
  }, [props.strikes, props.onRider]);
  const plucks = useRef(props.plucks);
  useEffect(() => {
    if (props.plucks === plucks.current) return;
    plucks.current = props.plucks;
    live.current.plucked = live.current.clock;
    kick.current();
  }, [props.plucks]);

  // The slotted masses for the load, and the stem cut at the top of the stack.
  useEffect(() => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return;
    const { half, tenth } = can ? { half: L.halfKg, tenth: L.tenthKg } : massStack(load);
    for (const el of svg.querySelectorAll<SVGGElement>("[data-mass]")) {
      const id = el.dataset.mass ?? "";
      const count = Number(id.slice(1));
      const on = id[0] === "h" ? count <= half : count <= tenth;
      el.style.display = on ? "" : "none";
      if (id[0] === "t")
        el.setAttribute("transform", translateAlong(P, [0, 0, -(L.halfKg - half) * L.massH]));
    }
    const top = L.stackFloor + half * L.massH + tenth * L.tenthH;
    const cut = svg.querySelector('[data-part="stem-cut"]');
    cut?.setAttribute("height", (at3([L.dropX, 0, top])[1] + 2000).toFixed(2));
  }, [load, can]);

  // The fork's stamp.
  useEffect(() => {
    const text = stage.current?.querySelector('[data-part="fork-label"] text');
    if (text) text.textContent = `${fork} Hz`;
  }, [fork]);

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    for (const svg of host.querySelectorAll("svg.sn-svg")) {
      if (props.pick) svg.setAttribute("data-pick", props.pick);
      else svg.removeAttribute("data-pick");
    }
    for (const el of host.querySelectorAll<SVGGElement>(".sn-rig .it"))
      el.toggleAttribute("data-on", el.dataset.g === props.pick);
  }, [props.pick]);

  // ---------- pointer and keys ----------
  const drag = useRef<{ id: number; x: number; moved: boolean; onBridge: boolean } | null>(null);
  const toLength = (clientX: number) => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return latest.current.length;
    const box = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    const px = vb.x + ((clientX - box.left) / box.width) * vb.width;
    const [a, b] = SONOMETER_SETUP.reach;
    const sx = (len: number) => at3([bridgeAt(len), 0, L.wc])[0];
    return a + ((px - sx(a)) / (sx(b) - sx(a))) * (b - a);
  };
  const nearBridge = (clientX: number) => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return false;
    const box = svg.getBoundingClientRect();
    const scale = box.width / svg.viewBox.baseVal.width;
    const bxScreen = box.left + at3([bridgeAt(live.current.l), 0, L.wc])[0] * scale;
    return Math.abs(clientX - bxScreen) < Math.max(18, 24 * scale);
  };
  const [lo, hi] = SONOMETER_SETUP.reach;
  const set = (next: number) => props.onLength(Math.round(clamp(next, lo, hi) * 1000) / 1000);

  return (
    <div
      ref={stage}
      className="iso-stage sn-stage"
      tabIndex={0}
      role="slider"
      aria-label={props.label}
      aria-valuemin={lo * 100}
      aria-valuemax={hi * 100}
      aria-valuenow={Math.round(props.length * 1000) / 10}
      aria-valuetext={`${(props.length * 100).toFixed(1)} cm between the bridges`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        const onBridge = nearBridge(event.clientX);
        drag.current = { id: event.pointerId, x: event.clientX, moved: false, onBridge };
        if (onBridge) event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const d = drag.current;
        if (!d || d.id !== event.pointerId) return;
        if (Math.abs(event.clientX - d.x) > 4) d.moved = true;
        if (d.onBridge) set(toLength(event.clientX));
      }}
      onPointerUp={(event) => {
        const d = drag.current;
        drag.current = null;
        if (!d || d.id !== event.pointerId) return;
        if (!d.moved && !d.onBridge) props.onStrike();
        else if (!d.moved && d.onBridge) props.onStrike();
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 0.01 : 0.001;
        if (event.key === "ArrowRight" || event.key === "ArrowUp") set(props.length + step);
        else if (event.key === "ArrowLeft" || event.key === "ArrowDown") set(props.length - step);
        else if (event.key === "PageUp") set(props.length + 0.01);
        else if (event.key === "PageDown") set(props.length - 0.01);
        else if (event.key === "Home") set(lo);
        else if (event.key === "End") set(hi);
        else if (event.key === " " || event.key === "Enter") props.onStrike();
        else return;
        event.preventDefault();
      }}
      // The drawing is put in on mount (see above): sized from the start, so nothing moves.
      style={
        { aspectRatio: `${L.width} / ${L.height}`, "--iso-ar": L.width / L.height } as CSSProperties
      }
    />
  );
}
