import { fitLine } from "@pa/analysis";
import {
  benchPeriod,
  convergingLens,
  correctBench,
  correctMixturesBench,
  correctSolidBench,
  fixQuestionsFor,
  hotSolid,
  lensPins,
  lensWorld,
  methodOfMixtures,
  mixturesPeak,
  ohmsLaw,
  ohmsLawWorld,
  solidPeak,
  solidWorld,
  trueReadings,
  labSolidWorld,
} from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/fix";
import "@pa/i18n/landing";
import "@pa/i18n/revision";
import { imageDistance } from "@pa/physics";

/**
 * The experiment cards' readings (landing page brief, decisions 4 and 5), worked out on the server
 * when the page is built, so the lab's solvers never ship with the landing page. Each card runs
 * its experiment as the lab does, on one bench: the same seed always builds the same apparatus,
 * so a screenshot can be checked against the lab.
 */
export const CARD_SEED = 1;
const G = 9.81;

/** Three values a card's feed shows in one row, already formatted. */
export type FeedRow = readonly [string, string, string];

export interface CardsData {
  pendulum: { rows: FeedRow[]; bars: { l: number; T: number; T2: number }[] };
  circuit: { rows: FeedRow[]; badge: string; resistor: number; positions: number };
  lens: { rows: FeedRow[]; badge: string; focalLengthCm: number };
  mixtures: { rows: FeedRow[]; badges: string[]; calorimeterKg: number };
  /** The two pins: the image found with a search pin, at the question's object distances. */
  pins: { rows: FeedRow[]; badge: string };
  /** A hot solid: the highest temperature for each metal the solid may be. */
  solid: { rows: FeedRow[]; badge: string };
}

/** The pendulum card's six lengths, m: the ones its bars stand for. */
export const PENDULUM_LENGTHS = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0] as const;

export function cardsData(): CardsData {
  const bars = PENDULUM_LENGTHS.map((l) => {
    const T = benchPeriod(G, l);
    return { l, T, T2: T * T };
  });

  const world = ohmsLawWorld(CARD_SEED);
  const circuitRows = ohmsLaw.jockeyPositions.map((pj): FeedRow => {
    const r = trueReadings(world, correctBench(pj));
    if (!r.ok) throw new Error("The card's circuit must be the lab's safe, correct one");
    return [
      `PJ ${(pj * 100).toFixed(1)} cm`,
      `I ${r.current.toFixed(2)} A`,
      `V ${r.voltage.toFixed(2)} V`,
    ];
  });

  const f = lensWorld(CARD_SEED).focalLength;
  const lensRows = convergingLens.objectDistances.map((u): FeedRow => {
    const v = imageDistance(u, f);
    const fromUV = (u * v) / (u + v);
    return [
      `u ${(u * 100).toFixed(1)} cm`,
      `v ${(v * 100).toFixed(1)} cm`,
      `f ${(fromUV * 100).toFixed(1)} cm`,
    ];
  });

  const pinsRows = lensPins.objectDistances.map((u): FeedRow => {
    const v = imageDistance(u, f);
    return [
      `u ${(u * 100).toFixed(1)} cm`,
      `v ${(v * 100).toFixed(1)} cm`,
      `f ${(((u * v) / (u + v)) * 100).toFixed(1)} cm`,
    ];
  });

  const solidRows = hotSolid.metals.map((metal): FeedRow => {
    const peak = solidPeak(correctSolidBench(labSolidWorld(metal))).temperature;
    return [`${metal.id}`, `θ ${peak.toFixed(1)} °C`, `c ${metal.c} J/(kg K)`];
  });
  const cardMetal = solidWorld(CARD_SEED).metal;

  const hot = methodOfMixtures.hot;
  const peaks = methodOfMixtures.volumes.map(
    (cold) => mixturesPeak(correctMixturesBench(cold)).temperature,
  );

  return {
    pendulum: {
      bars,
      rows: bars.map((b) => [
        `l ${b.l.toFixed(3)} m`,
        `T ${b.T.toFixed(3)} s`,
        `T² ${b.T2.toFixed(2)} s²`,
      ]),
    },
    circuit: {
      rows: circuitRows,
      resistor: world.resistor,
      positions: ohmsLaw.jockeyPositions.length,
      // The cells' emf, the quantity the student finds from the graph of V against I.
      badge: `E = ${world.emf.toFixed(2)} V`,
    },
    lens: { rows: lensRows, focalLengthCm: f * 100, badge: `f = ${(f * 100).toFixed(1)} cm` },
    mixtures: {
      rows: methodOfMixtures.volumes.map((cold, i): FeedRow => [
        `cold ${cold} cm³`,
        `θ ${peaks[i]!.toFixed(1)} °C`,
        `hot ${hot.volume} cm³`,
      ]),
      badges: peaks.map((p) => `θ = ${p.toFixed(1)} °C`),
      calorimeterKg: methodOfMixtures.calorimeter.mass,
    },
    pins: { rows: pinsRows, badge: `f = ${(f * 100).toFixed(1)} cm` },
    solid: {
      rows: solidRows,
      badge: `θ = ${solidPeak(correctSolidBench(labSolidWorld(cardMetal))).temperature.toFixed(1)} °C`,
    },
  };
}

/** One Fix the experiment question, in words: worked out here so its solvers stay on the server. */
export interface FixTry {
  readonly title: string;
  /** The causes' group, for a screen reader, and what is asked before one is picked. */
  readonly label: string;
  readonly ask: string;
  readonly causes: readonly {
    readonly text: string;
    readonly right: boolean;
    readonly says: string;
  }[];
}

export interface BentoData {
  /** The pendulum's T² against l at the card's six lengths, with its best line and the g it gives. */
  graph: { points: { x: number; y: number }[]; slope: number; intercept: number; g: number };
  /** Ohm's law, its first question: which mistake made the e.m.f. come out wrong. */
  fix: FixTry;
  /** Three lines from the pendulum's revision sheet, each under its heading there. */
  sheet: readonly { readonly title: string; readonly text: string; readonly formula?: true }[];
}

const FIX_FROM = "ohms-law";
/** How many of the question's causes the tile has room for. */
const CAUSES = 4;
function fixTry(): FixTry {
  const q = fixQuestionsFor(FIX_FROM)[0];
  if (!q) throw new Error(`${FIX_FROM} has no Fix the experiment question`);
  return {
    title: t(`fix.q.${q.id}.title` as MessageKey),
    label: t("fix.causes"),
    ask: t("fix.ask"),
    causes: q.choices.slice(0, CAUSES).map((c) => ({
      text: t(`fix.cause.${FIX_FROM}.${c.cause}` as MessageKey),
      right: c.verdict === "right",
      says: t(`fix.verdict.${c.verdict}` as MessageKey, { result: q.result }),
    })),
  };
}

/** What the feature tiles show: the graph a student would export, a question, and a sheet's lines. */
export function bentoData(): BentoData {
  const points = PENDULUM_LENGTHS.map((l) => ({ x: l, y: benchPeriod(G, l) ** 2 }));
  const fit = fitLine(points);
  return {
    graph: {
      points,
      slope: fit.slope,
      intercept: fit.intercept,
      g: (4 * Math.PI ** 2) / fit.slope,
    },
    fix: fixTry(),
    sheet: [
      { title: t("revision.formula"), text: t("landing.bento.sheet.formula"), formula: true },
      { title: t("revision.plot"), text: t("landing.bento.sheet.plot") },
      { title: t("revision.precautions"), text: t("landing.bento.sheet.precaution") },
    ],
  };
}
