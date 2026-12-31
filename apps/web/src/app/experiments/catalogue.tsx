import {
  ASSEMBLY_RULES,
  benchPeriod,
  convergingLens,
  correctLensBench,
  correctPinsBench,
  screenImage,
  correctMixturesBench,
  correctSolidBench,
  hotSolid,
  lensPins,
  lensWorld,
  LENS_PROCEDURE_RULES,
  methodOfMixtures,
  MIXTURES_PROCEDURE_RULES,
  mixturesPeak,
  correctBench,
  CORRECT_LEADS,
  ohmsLaw,
  trueReadings,
  ohmsLawWorld,
  PENDULUM_PARTS,
  PINS_PROCEDURE_RULES,
  PROCEDURE_RULES,
  simplePendulum,
  SOLID_PROCEDURE_RULES,
  solidPeak,
  solidWorld,
  TIMING_RULES,
} from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/catalogue";
import "@pa/i18n/simulations/names";
import "@pa/i18n/landing";
import "@pa/i18n/converging-lens-pages";
import "@pa/i18n/method-of-mixtures-pages";
import "@pa/i18n/ohms-law-pages";
import { SIMULATIONS, simulationHref } from "../_landing/simulations";
import { imageDistance, periodExact, periodSmallAngle } from "@pa/physics";
import type { Topic } from "@pa/ui";
import { BENCH_VIEWBOX } from "@pa/apparatus";

import { LensCardFigure } from "./lens-figure";
import { MixturesCardFigure } from "./mixtures-figure";
import { OhmsLawCardFigure } from "./ohms-law-figure";
import { PendulumFigure } from "./pendulum-figure";
import type { ReactNode } from "react";

import { byName, inOrder, TOPICS } from "../_topics/order";
import { CARD_SEED, cardsData } from "../_landing/cards-data";
import type { MenuTopic } from "../_landing/topic-menu";
import { barShape } from "../_landing/pendulum-bars";
import { lensApparatus } from "../lab/converging-lens/apparatus";
import { pinsApparatus } from "../lab/converging-lens-pins/apparatus";
import { hotSolidApparatus } from "../lab/method-of-mixtures-solid/apparatus";
import { mixturesApparatus } from "../lab/method-of-mixtures/apparatus";
import { ohmsLawApparatus } from "../lab/ohms-law/apparatus";

/**
 * Every lab that exists, as its page shows it (docs/content/experiment-pages-brief.md). Each
 * entry is read from the experiment's own definition, copy, rules and models: nothing about an
 * experiment is typed in here except which lab is which.
 */
export interface Entry {
  id: string;
  version: string;
  topic: Topic;
  title: string;
  aim: string;
  theory: string;
  /** What the student finds, as a noun phrase. */
  teaches: string;
  apparatus: string[];
  /** What the coach catches, one phrase per rule the lab runs. */
  catches: string[];
  /** The rule ids behind `catches`, for the test that keeps them in step. */
  rules: string[];
  model: { how: string; assumes: string; limits: string; validated: string };
  /** The other lab that finds the same thing another way. */
  sibling?: string;
  drawing: () => ReactNode;
  /** The practicals page's card: its figure (the board's drawing) and its reading badge. */
  card: { figure: Figure; badge: string };
}

/** A card's drawing, in its own units; `width` is how much of the card it fills. */
export interface Figure {
  viewBox: string;
  width: string;
  draw: () => ReactNode;
}

const ids = (rules: readonly { id: string }[]) => rules.map((r) => r.id);
const phrase = (id: string) => t(`catalogue.rule.${id}` as MessageKey);
const card = (id: string, params: Record<string, string | number> = {}) => ({
  how: t(`catalogue.model.${id}.how` as MessageKey, params),
  assumes: t(`catalogue.model.${id}.assumes` as MessageKey, params),
  limits: t(`catalogue.model.${id}.limits` as MessageKey, params),
  validated: t(`catalogue.model.${id}.validated` as MessageKey, params),
});
const cm = (m: number) => (m * 100).toFixed(m * 100 < 1 ? 1 : 0);

// The whole apparatus, the bench down to its feet, as the Ohm's law card shows its whole bench:
// nothing cut off and nothing faded (Mortey, 10 December 2026).
const CROP = { x: 0, y: 0, ...BENCH_VIEWBOX };
const cropBox = `${CROP.x} ${CROP.y} ${CROP.width} ${CROP.height}`;

/**
 * The pendulum as the lab draws it (packages/apparatus, the Anatomy kit), on paper, with the
 * bars of T² at the six lengths beside it, still.
 */
function pendulumDrawing() {
  const { bars } = cardsData().pendulum;
  const height = 228;
  const width = (height * CROP.width) / CROP.height;
  return (
    <>
      <g data-figure="paper">
        <PendulumFigure
          angle={0}
          stopwatchSeconds={0}
          viewBox={cropBox}
          rule={false}
          place={{ x: 0, y: 0, width, height }}
          fade={false}
        />
      </g>
      <g transform="translate(110 0) scale(0.62)">
        {bars.map((b, i) => (
          <g key={b.l} stroke="var(--pa-figure-ink)" strokeWidth="1" strokeLinejoin="round">
            {barShape(i, b, true, false).faces.map((f, k) => (
              <polygon key={k} points={f.points} fill={f.fill} />
            ))}
          </g>
        ))}
      </g>
    </>
  );
}

/** The Ohm's law bench's size in its own units (figures/ohms-law/build.mjs). */
const OHMS_ART = { width: 640, height: 366 };

/**
 * The Ohm's law bench as the lab draws it (packages/apparatus, the Anatomy kit): wired as the
 * diagram, the key open, the voltmeter reading the cells' emf from the lab's own model.
 */
function ohmsLawBench(place: { x: number; y: number; width: number; height: number }) {
  const world = ohmsLawWorld(CARD_SEED);
  const r = trueReadings(world, correctBench(undefined, false));
  const volts = r.ok ? r.voltage / world.voltmeter.scale![1] : 0;
  return (
    <OhmsLawCardFigure
      leads={CORRECT_LEADS}
      keyClosed={false}
      jockey={{ at: 0.6, pressed: false }}
      voltmeter={volts}
      viewBox={`0 0 ${OHMS_ART.width} ${OHMS_ART.height}`}
      place={place}
    />
  );
}

/** The lens bench's size in its own units (figures/converging-lens/build.mjs). */
const LENS_ART = { width: 640, height: 282 };

/**
 * A lens experiment's bench as the lab draws it (packages/apparatus, the Anatomy kit), set up for
 * the question's first distance: the screen at the sharp image, or the search pin at no
 * parallax, where the lab's own model puts them.
 */
function lensBench(
  method: "screen" | "pins",
  place: { x: number; y: number; width: number; height: number },
) {
  const world = lensWorld(CARD_SEED);
  if (method === "pins") {
    const b = correctPinsBench(world, lensPins.objectDistances[0]!);
    return (
      <LensCardFigure
        place={place}
        d={{ kind: "pins", object: b.object, lens: b.lens, pin: b.pin, image: undefined }}
      />
    );
  }
  const b = correctLensBench(world, convergingLens.objectDistances[0]!);
  const image = screenImage(world, b);
  return (
    <LensCardFigure
      place={place}
      d={{
        kind: "optical",
        ...b,
        objectHalfHeight: convergingLens.objectHalfHeight,
        image:
          image.kind === "image"
            ? {
                at: image.sharpestAt,
                magnification: image.magnification,
                blur: image.blur,
                offset: image.offset,
              }
            : undefined,
      }}
    />
  );
}
/** Fitted to the experiment page's 300 × 228 frame, centred. */
const lensPagePlace = () => {
  const h = (300 * LENS_ART.height) / LENS_ART.width;
  return { x: 0, y: (228 - h) / 2, width: 300, height: h };
};
const lensCard = (method: "screen" | "pins"): Figure => ({
  viewBox: `0 0 ${LENS_ART.width} ${LENS_ART.height}`,
  width: "100%",
  draw: () => lensBench(method, { x: 0, y: 0, ...LENS_ART }),
});

/** The mixtures bench's size in its own units (figures/method-of-mixtures/build.mjs). */
const MIXTURES_ART = { width: 640, height: 344 };

/**
 * A mixtures experiment's bench as the lab draws it (packages/apparatus, the Anatomy kit), ready
 * to start: for the water, the first cold volume in the calorimeter and the hot water in the
 * beaker; for the solid, the solid in the boiling water and the water in the calorimeter, all at
 * the temperatures the lab's own model starts from.
 */
function mixturesBench(
  method: "water" | "solid",
  place: { x: number; y: number; width: number; height: number },
) {
  if (method === "solid")
    return (
      <MixturesCardFigure
        place={place}
        d={{
          kind: "hot-solid",
          balance: undefined,
          water: hotSolid.water,
          covered: true,
          stirring: false,
          thermometer: methodOfMixtures.room,
          at: "beaker",
        }}
      />
    );
  return (
    <MixturesCardFigure
      place={place}
      d={{
        kind: "calorimeter",
        water: methodOfMixtures.volumes[0]!,
        beaker: methodOfMixtures.hot.volume,
        covered: true,
        stirring: false,
        thermometer: methodOfMixtures.room,
      }}
    />
  );
}
/** Fitted to the experiment page's 300 × 228 frame, centred. */
const mixturesPagePlace = () => {
  const h = (300 * MIXTURES_ART.height) / MIXTURES_ART.width;
  return { x: 0, y: (228 - h) / 2, width: 300, height: h };
};
const mixturesCard = (method: "water" | "solid"): Figure => ({
  viewBox: `0 0 ${MIXTURES_ART.width} ${MIXTURES_ART.height}`,
  width: "100%",
  draw: () => mixturesBench(method, { x: 0, y: 0, ...MIXTURES_ART }),
});

function entries(): Entry[] {
  const pendulumRules = [...TIMING_RULES, ...ASSEMBLY_RULES];
  const swing = (simplePendulum.amplitudeDeg * Math.PI) / 180;
  const longer =
    (periodExact({ length: simplePendulum.length, g: 9.81, amplitude: swing }) /
      periodSmallAngle({ length: simplePendulum.length, g: 9.81 }) -
      1) *
    100;
  const world = ohmsLawWorld(CARD_SEED);
  const metres = (m: number) => cm(m);
  // The badges' readings, each from the lab's own model on the landing cards' bench (CARD_SEED).
  const f = lensWorld(CARD_SEED).focalLength;
  const u = convergingLens.objectDistances[0]!;
  const badge = (id: string, value: string) => t(`practicals.badge.${id}` as MessageKey, { value });
  return [
    {
      id: simplePendulum.id,
      version: simplePendulum.version,
      topic: simplePendulum.topic,
      title: t("experiments.simple-pendulum.title"),
      aim: t("report.gen.aim"),
      theory: t("report.gen.theory"),
      teaches: t("catalogue.teaches.simple-pendulum"),
      apparatus: [
        ...PENDULUM_PARTS.map((p) =>
          t(`experiments.simple-pendulum.parts.${p}.name` as MessageKey),
        ),
      ],
      catches: pendulumRules.map((r) => phrase(r.id)),
      rules: ids(pendulumRules),
      model: card("simple-pendulum", {
        deg: simplePendulum.amplitudeDeg,
        percent: longer.toFixed(2),
      }),
      drawing: pendulumDrawing,
      card: {
        figure: {
          viewBox: cropBox,
          width: "34%",
          draw: () => (
            <g data-figure="paper">
              <PendulumFigure
                angle={0}
                stopwatchSeconds={0}
                viewBox={cropBox}
                rule={false}
                place={{ x: CROP.x, y: CROP.y, width: CROP.width, height: CROP.height }}
                fade={false}
              />
            </g>
          ),
        },
        badge: badge(simplePendulum.id, benchPeriod(9.81).toFixed(3)),
      },
    },
    {
      id: ohmsLaw.id,
      version: ohmsLaw.version,
      topic: ohmsLaw.topic,
      title: t("experiments.ohms-law.title"),
      aim: t("experiments.ohms-law.report.aim"),
      theory: t("experiments.ohms-law.report.theory"),
      teaches: t("catalogue.teaches.ohms-law"),
      apparatus: ohmsLawApparatus(world),
      catches: PROCEDURE_RULES.map((r) => phrase(r.id)),
      rules: ids(PROCEDURE_RULES),
      model: card("ohms-law"),
      drawing: () => {
        // Fitted to the experiment page's 300 × 228 frame, centred.
        const h = (300 * OHMS_ART.height) / OHMS_ART.width;
        return ohmsLawBench({ x: 0, y: (228 - h) / 2, width: 300, height: h });
      },
      card: {
        figure: {
          viewBox: `0 0 ${OHMS_ART.width} ${OHMS_ART.height}`,
          width: "100%",
          draw: () => ohmsLawBench({ x: 0, y: 0, ...OHMS_ART }),
        },
        badge: badge(ohmsLaw.id, world.emf.toFixed(2)),
      },
    },
    {
      id: convergingLens.id,
      version: convergingLens.version,
      topic: convergingLens.topic,
      title: t("experiments.converging-lens.title"),
      aim: t("experiments.converging-lens.report.aim"),
      theory: t("experiments.converging-lens.report.theory"),
      teaches: t("catalogue.teaches.converging-lens"),
      apparatus: lensApparatus(),
      catches: LENS_PROCEDURE_RULES.map((r) => phrase(r.id)),
      rules: ids(LENS_PROCEDURE_RULES),
      model: card("converging-lens", {
        index: convergingLens.lens.index,
        aperture: (convergingLens.lens.aperture * 100).toFixed(1),
        f: metres(convergingLens.lens.focalLength),
      }),
      sibling: lensPins.id,
      drawing: () => lensBench("screen", lensPagePlace()),
      card: {
        figure: lensCard("screen"),
        badge: badge(convergingLens.id, (imageDistance(u, f) * 100).toFixed(1)),
      },
    },
    {
      id: lensPins.id,
      version: lensPins.version,
      topic: lensPins.topic,
      title: t("experiments.converging-lens-pins.title"),
      aim: t("experiments.converging-lens-pins.report.aim"),
      theory: t("experiments.converging-lens-pins.report.theory"),
      teaches: t("catalogue.teaches.converging-lens-pins"),
      apparatus: pinsApparatus(),
      catches: PINS_PROCEDURE_RULES.map((r) => phrase(r.id)),
      rules: ids(PINS_PROCEDURE_RULES),
      model: card("converging-lens-pins", {
        eye: metres(lensPins.view.eyeBehind),
        head: metres(lensPins.view.head),
        arcmin: Math.round((lensPins.view.acuity * 180 * 60) / Math.PI),
      }),
      sibling: convergingLens.id,
      drawing: () => lensBench("pins", lensPagePlace()),
      card: {
        figure: lensCard("pins"),
        badge: badge(lensPins.id, (f * 100).toFixed(1)),
      },
    },
    {
      id: methodOfMixtures.id,
      version: methodOfMixtures.version,
      topic: methodOfMixtures.topic,
      title: t("experiments.method-of-mixtures.title"),
      aim: t("experiments.method-of-mixtures.report.aim"),
      theory: t("experiments.method-of-mixtures.report.theory"),
      teaches: t("catalogue.teaches.method-of-mixtures"),
      apparatus: mixturesApparatus(),
      catches: MIXTURES_PROCEDURE_RULES.map((r) => phrase(r.id)),
      rules: ids(MIXTURES_PROCEDURE_RULES),
      model: card("method-of-mixtures", {
        room: methodOfMixtures.room,
        hot: methodOfMixtures.hot.temperature,
      }),
      sibling: hotSolid.id,
      drawing: () => mixturesBench("water", mixturesPagePlace()),
      card: {
        figure: mixturesCard("water"),
        badge: badge(
          methodOfMixtures.id,
          mixturesPeak(correctMixturesBench(methodOfMixtures.volumes[0]!)).temperature.toFixed(1),
        ),
      },
    },
    {
      id: hotSolid.id,
      version: hotSolid.version,
      topic: hotSolid.topic,
      title: t("experiments.method-of-mixtures-solid.title"),
      aim: t("experiments.method-of-mixtures-solid.report.aim"),
      theory: t("experiments.method-of-mixtures-solid.report.theory"),
      teaches: t("catalogue.teaches.method-of-mixtures-solid"),
      apparatus: hotSolidApparatus(),
      catches: SOLID_PROCEDURE_RULES.map((r) => phrase(r.id)),
      rules: ids(SOLID_PROCEDURE_RULES),
      model: card("method-of-mixtures-solid", { metals: hotSolid.metals.length }),
      sibling: methodOfMixtures.id,
      drawing: () => mixturesBench("solid", mixturesPagePlace()),
      card: {
        figure: mixturesCard("solid"),
        badge: badge(
          hotSolid.id,
          solidPeak(correctSolidBench(solidWorld(CARD_SEED))).temperature.toFixed(1),
        ),
      },
    },
  ];
}

/** Every experiment, topic by topic, from A to Z (app/_topics/order.ts). */
export const CATALOGUE: readonly Entry[] = inOrder(entries(), (e) => e.title);
/** The same from A to Z by name alone, for a list with no topic headings. */
export const BY_NAME: readonly Entry[] = CATALOGUE.toSorted((a, b) => byName(a.title, b.title));

export const entry = (id: string) => CATALOGUE.find((e) => e.id === id);

/**
 * The topics in the header's menus and the footer, from A to Z: each one with something to open. A
 * topic with practicals lists them (each opening its lab) and links to the practicals page filtered
 * to it, then its simulations (ADR 0049). One with neither is left out until its first arrives.
 */
export function topicMenu(): MenuTopic[] {
  const filled = TOPICS.filter(
    (topic) =>
      CATALOGUE.some((e) => e.topic === topic) ||
      SIMULATIONS.some((s) => s.topic === topic && s.live),
  );
  return filled.map((topic) => {
    const name = t(`catalogue.topic.${topic}` as MessageKey);
    const practicals = CATALOGUE.filter((e) => e.topic === topic).map((e) => ({
      id: e.id,
      title: e.title,
      href: labLinks(e.id).open,
    }));
    const sims = inOrder(
      SIMULATIONS.filter((s) => s.topic === topic),
      (s) => t(`sim.name.${s.id}` as MessageKey),
    );
    return {
      topic,
      name,
      simulations:
        sims.length > 0
          ? {
              heading: t("landing.nav.simulationsHeading"),
              items: sims.map((s) => ({
                id: s.id,
                title: t(`sim.name.${s.id}` as MessageKey),
                href: s.live ? simulationHref(s.id) : undefined,
                soon: s.live ? undefined : t("landing.nav.comingNext"),
              })),
            }
          : undefined,
      all:
        practicals.length > 0
          ? {
              href: `/experiments?topic=${topic}`,
              label: t("landing.nav.allTopic", { topic: name.toLowerCase() }),
            }
          : undefined,
      practicals,
    };
  });
}

/** The lab's own address for an experiment, and its model check, sheets and exam. */
export const labLinks = (id: string) => ({
  open: `/lab/${id}`,
  check: `/lab/${id}/check`,
  sheets: `/lab/${id}/sheets`,
  exam: `/lab/${id}/exam`,
});
