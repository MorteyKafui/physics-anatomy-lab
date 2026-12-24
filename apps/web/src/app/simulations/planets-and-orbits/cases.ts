/** The paths with a name, the real planets and satellites, and the sums of each. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/planets-and-orbits";
import { EARTH_GM, EARTH_IN_SUNS, GRAVITATION, SUN_GM } from "@pa/physics";

import { snap } from "../_screen/logic";
import type { Cases, Formula, Happens } from "../_screen/types";
import {
  DAY,
  FAST,
  fateOf,
  GROUND,
  isCircle,
  kmOf,
  momentOf,
  overAt,
  readingsOf,
  scaleOf,
  SPEED,
  startOf,
  type OrbitState,
} from "./model";

/** Its set-up with another speed. */
export const withSpeed = (s: OrbitState, kms: number): OrbitState =>
  s.round === "earth" ? { ...s, fast: snap(kms, FAST) } : { ...s, speed: snap(kms, SPEED) };

/** Just over what gets away, on the speed's own steps. */
const leaving = (s: OrbitState) => {
  const { step } = s.round === "earth" ? FAST : SPEED;
  return withSpeed(s, (Math.floor(readingsOf(s).escape / step) + 1) * step);
};
const isLeaving = (s: OrbitState) =>
  fateOf({ ...s, cut: undefined }) === "away" && startOf(s).speed < readingsOf(s).escape * 1.02;

/**
 * Where three planets are nearest the Sun and how fast they move there (NASA planetary fact sheets:
 * perihelion and greatest speed), on the controls' own steps: each year comes within a hundredth
 * of the real one.
 */
export const PLANETS = {
  venus: { distance: 0.72, speed: 35.2 },
  earth: { distance: 0.98, speed: 30.4 },
  mars: { distance: 1.38, speed: 26.5 },
} as const;
/**
 * Three real circles round the Earth: the Space Station, about 420 km up; a GPS satellite, about
 * 20 200 km up; and one that keeps over the same place, about 35 800 km up.
 */
export const SATELLITES = {
  station: { out: 6.8, fast: 7.66 },
  gps: { out: 26.6, fast: 3.87 },
  still: { out: 42.2, fast: 3.07 },
} as const;
type Planet = keyof typeof PLANETS;
type Satellite = keyof typeof SATELLITES;

const planetOf = (s: OrbitState) =>
  s.star === 1
    ? (Object.keys(PLANETS) as Planet[]).find(
        (id) => PLANETS[id].distance === s.distance && PLANETS[id].speed === s.speed,
      )
    : undefined;
const satelliteOf = (s: OrbitState) =>
  (Object.keys(SATELLITES) as Satellite[]).find(
    (id) => SATELLITES[id].out === s.out && SATELLITES[id].fast === s.fast,
  );

const pathOf = (s: OrbitState) => {
  const fate = fateOf({ ...s, cut: undefined });
  if (fate === "in") return "in";
  if (fate === "away") return isLeaving(s) ? "leaving" : undefined;
  return isCircle({ ...s, cut: undefined }) ? "circle" : "ellipse";
};

const option = (id: string, set: (s: OrbitState) => OrbitState, after?: string) => ({
  id,
  label: t(`or.case.${id}` as MessageKey),
  set: (s: OrbitState) => set({ ...s, cut: undefined }),
  ...(after ? { after } : {}),
});
export const PLANET_CASES: Cases<OrbitState> = {
  label: t("or.case"),
  options: [
    // Each one that would find something for the visitor waits until it is found.
    option("circle", (s) => withSpeed(s, readingsOf(s).circle), "circle"),
    option("ellipse", (s) => withSpeed(s, readingsOf(s).circle * 0.8)),
    option("leaving", leaving, "away"),
    option("in", (s) => withSpeed(s, SPEED.min)),
    option("venus", (s) => ({ ...s, star: 1, ...PLANETS.venus }), "circle"),
    option("earth", (s) => ({ ...s, star: 1, ...PLANETS.earth }), "circle"),
    option("mars", (s) => ({ ...s, star: 1, ...PLANETS.mars })),
  ],
  now: (s) => planetOf(s) ?? pathOf(s),
};
export const SATELLITE_CASES: Cases<OrbitState> = {
  label: t("or.case.sat"),
  options: [
    option("station", (s) => ({ ...s, ...SATELLITES.station }), "level"),
    option("gps", (s) => ({ ...s, ...SATELLITES.gps }), "level"),
    option("still", (s) => ({ ...s, ...SATELLITES.still }), "still"),
    option("lands", (s) => withSpeed(s, readingsOf(s).circle * 0.4), "lands"),
    // Faster than a circle, not slower: from low down a slower one would hit the ground.
    option("ellipse", (s) => withSpeed(s, readingsOf(s).circle * 1.15)),
    option("leaving", leaving),
  ],
  now: (s) => {
    const path = pathOf(s);
    return satelliteOf(s) ?? (path === "in" ? "lands" : path === "circle" ? undefined : path);
  },
};

/** "5.9722×10²⁴": five figures, as they are printed and worked with. */
const RAISED = "⁰¹²³⁴⁵⁶⁷⁸⁹";
function power(v: number, places = 4) {
  const [digits, to] = v.toExponential(places).split("e") as [string, string];
  const raised = [...String(Math.abs(Number(to)))].map((d) => RAISED[Number(d)]).join("");
  return {
    said: `${digits}×10${to.startsWith("-") ? "⁻" : ""}${raised}`,
    v: Number(`${digits}e${to}`),
  };
}

/** What the satellite is taken to weigh, for its pull: a tonne. */
const TONNE = 1000;

/** What the time once round is, against one turn of the Earth. */
export const keepsStill = (s: OrbitState) => {
  const { turn } = readingsOf(s);
  return s.round === "earth" && isCircle(s) && turn !== undefined && Math.abs(turn - DAY) < 0.15;
};

export function happensOf(s: OrbitState): Happens {
  const earth = s.round === "earth";
  const r = readingsOf(s);
  const fate = fateOf(s);
  const { metres, seconds } = scaleOf(s);
  const start = startOf(s);
  const time = t(earth ? "or.unit.hours" : "or.unit.years");
  const body = earth ? "earth" : "star";
  const says = (key: string) => t(`or.formula.${key}` as MessageKey);
  const row = (id: string, value: string, change?: string) => ({
    id,
    name: t(`or.row.${id}` as MessageKey, { body: t(`or.body.${body}` as MessageKey) }),
    value,
    change,
  });
  const far = (v: number) => (earth ? kmOf(v) : `${v.toFixed(3)} ${t("or.unit.au")}`);
  const fast = (v: number) => (earth ? v.toFixed(2) : v.toFixed(1));

  const G = power(GRAVITATION);
  const M = power((earth ? EARTH_GM : SUN_GM * s.star) / GRAVITATION);
  const m = earth
    ? { said: String(TONNE), v: TONNE }
    : power((SUN_GM * EARTH_IN_SUNS) / GRAVITATION);
  const d = power(start.distance * metres);
  const circle = Math.sqrt((G.v * M.v) / d.v) / 1000;
  const pull: Formula = {
    says: says(`pull.${body}`),
    formula: "F = G × M × m ÷ r²",
    worked: `F = ${G.said} × ${M.said} × ${m.said} ÷ (${d.said})² = ${
      earth
        ? `${Math.round((G.v * M.v * m.v) / d.v ** 2)} N`
        : `${power((G.v * M.v * m.v) / d.v ** 2, 2).said} N`
    }`,
  };
  const level: Formula = {
    says: says("circle"),
    formula: "v = √(G × M ÷ r)",
    worked: `v = √(${G.said} × ${M.said} ÷ ${d.said}) ÷ 1000 = ${fast(circle)} km/s`,
  };
  const name = t(
    `or.happens.${
      fate === "straight"
        ? "straight"
        : fate === "round"
          ? earth
            ? (keepsStill(s) && "still") || (isCircle(s) && "level") || "swings"
            : (planetOf(s) ?? (isCircle(s) ? "circle" : "ellipse"))
          : `${fate}.${body}`
    }` as MessageKey,
  );
  const kind =
    fate === "round"
      ? keepsStill(s)
        ? "still"
        : isCircle(s) && !(planetOf(s) && !earth)
          ? "circle"
          : "ellipse"
      : fate;
  const why = t(`or.happens.${kind}.why.${body}` as MessageKey);
  const near = row("nearest", far(r.nearest), `${fast(r.nearSpeed)} km/s`);

  if (fate === "straight") {
    const v = Number(fast(momentOf(s, s.cut!).speed));
    const unitTime = power(seconds);
    // A year in AU, or an hour in km.
    const on = earth ? v * 3600 : (v * unitTime.v) / power(metres / 1000).v;
    return {
      title: name,
      formulas: [
        {
          says: says("straight"),
          formula: "d = v × t",
          worked: earth
            ? `d = ${v} × 3600 = ${Math.round(on)} km`
            : `d = ${v} × ${unitTime.said} ÷ ${power(metres / 1000).said} = ${on.toFixed(2)} ${t("or.unit.au")}`,
        },
      ],
      rows: [
        row("speed", `${fast(v)} km/s`, t("or.row.same")),
        row(
          earth ? "hour" : "year",
          earth ? kmOf(on / 1000) : `${on.toFixed(2)} ${t("or.unit.au")}`,
        ),
      ],
      why,
    };
  }
  if (fate === "away")
    return {
      title: name,
      formulas: [
        pull,
        {
          says: says("escape"),
          formula: "v = √(2 × G × M ÷ r)",
          worked: `v = √(2 × ${G.said} × ${M.said} ÷ ${d.said}) ÷ 1000 = ${fast(circle * Math.SQRT2)} km/s`,
        },
      ],
      rows: [row("speed", `${fast(start.speed)} km/s`), near],
      why,
    };
  if (fate === "in") {
    const over = overAt(s);
    return {
      title: name,
      formulas: [pull, level],
      rows: [
        row("speed", `${fast(start.speed)} km/s`, t("or.row.tooSlow")),
        row("meets", `${over.toFixed(2)} ${time}`, `${fast(momentOf(s, over).speed)} km/s`),
      ],
      why,
    };
  }
  const [a, T] = [power(r.halfWidth! * metres), power(seconds)];
  const once = (2 * Math.PI * Math.sqrt(a.v ** 3 / (G.v * M.v))) / T.v;
  const clock = earth ? "3600" : T.said;
  return {
    title: name,
    formulas: [
      pull,
      level,
      {
        says: says(`turn.${body}`),
        formula: "T² = 4π² × a³ ÷ (G × M)",
        worked: `T = 2π × √((${a.said})³ ÷ (${G.said} × ${M.said})) ÷ ${clock} = ${once.toFixed(2)} ${time}`,
      },
    ],
    rows: [
      near,
      row("furthest", far(r.furthest), `${fast(r.farSpeed)} km/s`),
      // A circle is as wide as it is long, and its two foci are one.
      ...(isCircle(s)
        ? []
        : [
            row("axes", `${far(r.halfWidth!)}, ${far(r.halfHeight!)}`),
            row("empty", far(r.empty!)),
          ]),
      ...(earth
        ? [row("height", far(r.nearest - GROUND)), row("day", `${(DAY / r.turn!).toFixed(2)}`)]
        : []),
    ],
    why,
  };
}
