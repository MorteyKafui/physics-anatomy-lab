/**
 * The Doppler effect with a siren faster than sound: the same track, with its own controls, graphs
 * and things to find. Nothing is heard until the cone of piled-up waves comes by.
 */
import { BOOM_LASTS } from "@pa/apparatus/doppler-effect";
import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/doppler-effect";

import { snap } from "../_screen/logic";
import type { Happens, Simulation } from "../_screen/types";
import {
  ASIDE,
  boomOf,
  bothHeard,
  coneOf,
  endOf,
  FASTER,
  INITIAL,
  SOUND,
  type DopplerState,
} from "./model";

const c1 = SOUND.toFixed(1);
const hz = (v: number) => `${v.toFixed(0)} Hz`;
const deg = (s: DopplerState) => `${coneOf(s).degrees.toFixed(1)}°`;
const ms = (seconds: number) => (seconds * 1000).toFixed(0);

/** What the meter says: nothing, the boom, and then the sound that comes the right way round. */
export function meterOf(s: DopplerState, seconds: number): string {
  const since = seconds - boomOf(s).time;
  if (since < 0) return t("dp.meter.quiet");
  if (since < BOOM_LASTS) return t("dp.meter.boom");
  return hz(bothHeard(s, seconds)![0].pitch);
}

/** Each of the two sounds, Hz, from the boom to the end of the run. */
export const soundOf = (s: DopplerState, which: 0 | 1, seconds: number) =>
  seconds > endOf(s) * (1 + 1e-9)
    ? Number.NaN
    : (bothHeard(s, seconds)?.[which].pitch ?? Number.NaN);

export function happensFaster(s: DopplerState): Happens {
  const r = coneOf(s);
  return {
    title: t("dp.fast.title"),
    formulas: [
      {
        says: t("dp.fast.says.cone"),
        formula: "sin θ = c ÷ vₛ",
        worked: t("dp.fast.worked.cone", {
          sum: `${c1} ÷ ${s.faster} = ${(SOUND / s.faster).toFixed(3)}`,
          angle: deg(s),
        }),
      },
      {
        says: t("dp.fast.says.past"),
        formula: "x = d ÷ tan θ",
        worked: `= ${s.aside} ÷ tan ${deg(s)} = ${r.past.toFixed(1)} m`,
      },
      {
        says: t("dp.fast.says.forwards"),
        formula: "f′ = f × c ÷ (vₛ + c)",
        worked: `= ${s.pitch} × ${c1} ÷ (${s.faster} + ${c1}) = ${hz(r.forwards)}`,
      },
      {
        says: t("dp.fast.says.backwards"),
        formula: "f′ = f × c ÷ (vₛ − c)",
        worked: `= ${s.pitch} × ${c1} ÷ (${s.faster} − ${c1}) = ${hz(r.backwards)}`,
      },
    ],
    rows: [
      { id: "before", name: t("dp.fast.row.before"), value: t("dp.fast.row.before.value") },
      {
        id: "boom",
        name: t("dp.fast.row.boom"),
        value: t("dp.fast.row.boom.value", { ms: ms(r.late) }),
      },
      { id: "after", name: t("dp.fast.row.after"), value: t("dp.fast.row.after.value") },
    ],
    why: t("dp.fast.happens"),
  };
}

/** "Soon" after the siren has gone by, ms. */
const SOON = 10;
const angleAt = (v: number) => coneOf({ ...INITIAL, faster: v }).degrees;

/** The screen for it, from the one for a siren slower than sound. */
export function fasterThanSound(slow: Simulation<DopplerState>): Simulation<DopplerState> {
  const own = (id: string) => slow.controls.find((c) => c.id === id)!;
  return {
    ...slow,
    question: t("dp.fast.question"),
    lead: t("dp.fast.lead"),
    initial: { ...INITIAL, which: "faster" },
    // The whole run takes a third of a second.
    rate: 0.1,
    run: {
      ...slow.run!,
      said: t("dp.fast.said.release"),
      ends: {
        at: endOf,
        said: (s) => t("dp.fast.said.end", { past: coneOf(s).past.toFixed(0) }),
      },
      step: 0.005,
      time: {
        unit: "s",
        axis: t("dp.fast.time"),
        rates: [
          { rate: 0.1, label: t("dp.fast.rate.10") },
          { rate: 0.03, label: t("dp.fast.rate.30") },
          { rate: 0.01, label: t("dp.fast.rate.100") },
        ],
      },
      tracks: [
        {
          id: "heard",
          name: t("dp.track.name"),
          title: t("dp.fast.track.title"),
          yLabel: t("dp.track.y"),
          lines: [
            { name: t("dp.fast.track.forwards"), at: (s, time) => soundOf(s, 0, time) },
            { name: t("dp.fast.track.backwards"), at: (s, time) => soundOf(s, 1, time) },
          ],
          range: (s) => [0, Math.ceil((coneOf(s).backwards * 2) / 500) * 500],
          label: (s) =>
            t("dp.fast.track.label", {
              at: ms(boomOf(s).time),
              a: hz(soundOf(s, 0, endOf(s))),
              b: hz(soundOf(s, 1, endOf(s))),
            }),
        },
      ],
    },
    controls: [
      own("case"),
      {
        kind: "number",
        id: "faster",
        label: t("dp.siren"),
        unit: t("dp.unit.v"),
        unitName: t("dp.unit.vName"),
        spec: FASTER,
        note: (s) => t("dp.fast.note", { times: coneOf(s).times.toFixed(2) }),
        get: (s) => s.faster,
        set: (s, v) => ({ ...s, faster: snap(v, FASTER) }),
      },
      {
        kind: "number",
        id: "aside",
        label: t("dp.aside"),
        unit: t("dp.unit.m"),
        unitName: t("dp.unit.mName"),
        spec: ASIDE,
        note: () => t("dp.fast.aside"),
        get: (s) => s.aside,
        set: (s, aside) => ({ ...s, aside: snap(aside, ASIDE) }),
      },
      own("pitch"),
    ],
    watch: (s) => ({ value: coneOf(s).past.toFixed(1), unit: t("dp.fast.watch") }),
    readings: (s) => {
      const r = coneOf(s);
      return [
        { id: "sound", label: t("dp.read.sound"), value: `${c1} m/s` },
        { id: "times", label: t("dp.fast.read.times"), value: r.times.toFixed(2) },
        { id: "angle", label: t("dp.fast.read.angle"), value: deg(s) },
        { id: "past", label: t("dp.fast.read.past"), value: `${r.past.toFixed(1)} m` },
        { id: "late", label: t("dp.fast.read.late"), value: `${ms(r.late)} ms` },
        { id: "forwards", label: t("dp.fast.read.forwards"), value: hz(r.forwards) },
        { id: "backwards", label: t("dp.fast.read.backwards"), value: hz(r.backwards) },
      ];
    },
    graphs: [
      {
        id: "angle",
        name: t("dp.fast.angle.name"),
        title: t("dp.fast.angle.title"),
        xLabel: t("dp.wave.x"),
        yLabel: t("dp.fast.angle.y"),
        xMin: 340,
        xMax: 720,
        yMax: 100,
        line: () =>
          Array.from({ length: 121 }, (_, i): [number, number] => {
            // Close together at first, where it is steepest.
            const v = SOUND * 1.00001 + (720 - SOUND) * (i / 120) ** 2;
            return [v, angleAt(v)];
          }),
        point: (s) => [s.faster, coneOf(s).degrees],
        curve: () => "",
        caption: () => t("dp.fast.angle.caption"),
        label: (s) => t("dp.fast.angle.label", { v: s.faster, angle: deg(s) }),
      },
      {
        id: "late",
        name: t("dp.fast.late.name"),
        title: t("dp.fast.late.title"),
        xLabel: t("dp.fast.late.x"),
        yLabel: t("dp.fast.late.y"),
        xMax: 50,
        yMax: 140,
        line: (s) => [0, 50].map((aside) => [aside, coneOf({ ...s, aside }).late * 1000] as const),
        point: (s) => [s.aside, coneOf(s).late * 1000],
        curve: (s) => `${s.faster}`,
        caption: () => t("dp.fast.late.caption"),
        label: (s) => t("dp.fast.late.label", { m: s.aside, ms: ms(coneOf(s).late) }),
      },
    ],
    happens: happensFaster,
    prompts: [
      {
        id: "thirty",
        text: t("dp.fast.try.thirty"),
        found: (s) => s.which === "faster" && Math.abs(coneOf(s).degrees - 30) <= 0.5,
        why: (s) => t("dp.fast.try.thirty.why", { v: s.faster, c: SOUND.toFixed(0) }),
      },
      {
        id: "far",
        text: t("dp.fast.try.far"),
        found: (s) => s.which === "faster" && coneOf(s).past >= 50,
        why: (s) =>
          t("dp.fast.try.far.why", { past: coneOf(s).past.toFixed(0), ms: ms(coneOf(s).late) }),
      },
      {
        id: "soon",
        text: t("dp.fast.try.soon", { ms: SOON }),
        found: (s) => s.which === "faster" && coneOf(s).late * 1000 <= SOON,
        why: (s) => t("dp.fast.try.soon.why", { ms: ms(coneOf(s).late), angle: deg(s) }),
      },
    ],
    why: t("dp.fast.why"),
    hint: (s) => t(s.trap ? "dp.figure.hint.cone" : "dp.fast.hint"),
    readout: (s) => t("dp.fast.readout", { v: s.faster, angle: deg(s) }),
  };
}
