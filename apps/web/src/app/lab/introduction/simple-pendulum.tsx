"use client";

import { PendulumDiagram, PendulumPartView } from "@pa/apparatus";
import {
  benchPeriod,
  bobAngle,
  CORRECT_ASSEMBLY,
  LENGTHS,
  PENDULUM_PARTS,
  simplePendulum as E,
} from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/introduction/simple-pendulum";
import { ANTICIPATED_EVENT, DEFAULT_ENVIRONMENT, METRE_RULE } from "@pa/instruments";
import { useRef, useState } from "react";

import { BenchStage } from "../bench-stage";
import { Stage } from "../stage";

import type { IntroBenchProps, Introduction } from "./types";

const P = "experiments.simple-pendulum.parts";
/** Every part, with the metre rule the student reads l from. */
const APPARATUS = [...PENDULUM_PARTS, "rule"] as const;
type Part = (typeof APPARATUS)[number];
const LETTERS = Object.fromEntries(
  APPARATUS.map((p, i) => [p, String.fromCharCode(65 + i)]),
) as Record<Part, string>;

const NUMBERS = {
  leastCount: E.stopwatch.resolution,
  reaction: ANTICIPATED_EVENT.meanDelay,
  swings: E.swings,
  min: LENGTHS.min.toFixed(1),
  max: LENGTHS.max.toFixed(1),
};
const g = DEFAULT_ENVIRONMENT.g;
const metres = (cm: number) => cm / 100;

/** The pendulum swinging at the length set. Changing the length carries the swing on from where it is. */
function Bench({ values, time, part, quiet, label }: IntroBenchProps) {
  const box = useRef<HTMLDivElement>(null);
  const length = metres(values.length!);
  const period = benchPeriod(g, length);
  // The swing so far, in seconds of the present period: a new length keeps the bob where it is.
  const [swing, setSwing] = useState({ period, offset: 0 });
  let { offset } = swing;
  if (swing.period !== period) {
    offset = ((time + swing.offset) * period) / swing.period - time;
    setSwing({ period, offset });
  }
  return (
    <Stage label={t("intro.stage")}>
      <BenchStage
        box={box}
        bench={{
          angle: quiet ? 0 : bobAngle(time + offset, period),
          stopwatchSeconds: 0,
          length,
          assembly: CORRECT_ASSEMBLY,
          rule: true,
          ...(part ? { highlight: part.id as Part, letters: { [part.id]: part.letter } } : {}),
          label,
        }}
        slots={[]}
        held={undefined}
        onPlace={() => undefined}
        magnifier={undefined}
        onMagnifier={() => undefined}
      />
    </Stage>
  );
}

export const introduction: Introduction = {
  id: E.id,
  numbers: NUMBERS,
  parts: APPARATUS.map((id) => ({
    id,
    letter: LETTERS[id],
    name: t(`${P}.${id}.name` as MessageKey),
    what: t(`${P}.${id}.what` as MessageKey, NUMBERS),
    handle: t(`${P}.${id}.handle` as MessageKey),
    ...(id === "watch"
      ? { least: t(`${P}.watch.leastCount`, { leastCount: E.stopwatch.resolution }) }
      : id === "rule"
        ? { least: t(`${P}.rule.leastCount`, { leastCount: METRE_RULE.resolution }) }
        : {}),
    symbol: t(`${P}.${id}.symbol` as MessageKey),
  })),
  controls: [
    // From a quarter of a metre, so the student can make the thread four times as long.
    {
      id: "length",
      unit: "cm",
      min: 25,
      max: LENGTHS.max * 100,
      start: 80,
      least: METRE_RULE.resolution,
      fine: 1,
      coarse: 10,
    },
  ],
  moves: true,
  read: ({ length }) => ({
    shown: [{ id: "period", value: benchPeriod(g, metres(length!)).toFixed(2), unit: "s" }],
    note: "any",
    params: { length: length! },
  }),
  Bench,
  Look: ({ part, ...rest }) => <PendulumPartView part={part as Part} {...rest} />,
  Diagram: ({ part }) => (
    <PendulumDiagram
      highlight={part as Part}
      letters={LETTERS}
      label={t("experiments.simple-pendulum.meet.diagramAlt")}
    />
  ),
  words: ["oscillation", "period", "slope"],
};
