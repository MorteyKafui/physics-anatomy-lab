"use client";

import { OhmsLawPartView, type OhmsLawPart } from "@pa/apparatus/ohms-law-figure";
import { CORRECT_LEADS, correctBench, ohmsLaw as E, trueReadings } from "@pa/experiments";
import type { OhmsLawWorld } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/introduction/ohms-law";
import { METRE_RULE } from "@pa/instruments";

import { MeterDials, OhmsLawBenchStage } from "../ohms-law/bench";
import { OhmsLawDiagram } from "../ohms-law/diagram";
import { LETTERS, OHMS_LAW_APPARATUS, partName } from "../ohms-law/shelf-state";
import { Stage } from "../stage";

import type { IntroBenchProps, Introduction } from "./types";

const P = "experiments.ohms-law";
/** The parts as marked, with true meters: the student's own set differs a little, as real ones do. */
const WORLD: OhmsLawWorld = {
  emf: E.cell.emf,
  internalResistance: E.cell.internalResistance,
  resistor: E.resistor,
  wireResistance: E.wire.resistance,
  wireLength: E.wire.length,
  ammeter: E.ammeter,
  voltmeter: E.voltmeter,
};
const fullScale = { ammeter: E.ammeter.scale![1], voltmeter: E.voltmeter.scale![1] };
const NUMBERS = {
  emf: E.cell.emf,
  ohms: E.resistor,
  ammeterLeast: E.ammeter.resolution,
  ammeterMax: fullScale.ammeter,
  voltmeterLeast: E.voltmeter.resolution,
  voltmeterMax: fullScale.voltmeter,
  ruleLeast: METRE_RULE.resolution,
  wireLength: E.wire.length,
};

/** I and V with the jockey at PJ, cm, from the circuit itself. */
function meters(pj: number) {
  const r = trueReadings(WORLD, correctBench(pj / 100));
  if (!r.ok) throw new RangeError(`the jockey cannot press at ${pj} cm`);
  return r;
}

function Bench({ values, part, quiet, label }: IntroBenchProps) {
  const pj = values.jockey!;
  const { current, voltage } = meters(pj);
  const needles = {
    ammeter: current / fullScale.ammeter,
    voltmeter: voltage / fullScale.voltmeter,
  };
  return (
    <Stage
      label={t("intro.stage")}
      size="wide"
      closeUp={
        !quiet && (
          <MeterDials
            {...needles}
            captions={{
              ammeter: t(`${P}.measure.dialAmmeter`, { least: E.ammeter.resolution }),
              voltmeter: t(`${P}.measure.dialVoltmeter`, { least: E.voltmeter.resolution }),
            }}
          />
        )
      }
    >
      <OhmsLawBenchStage
        figure={{
          leads: CORRECT_LEADS,
          keyClosed: true,
          jockey: { at: pj / 100, pressed: true },
          wireLength: E.wire.length,
          ...needles,
          ...(part
            ? { highlight: part.id as OhmsLawPart, letters: { [part.id]: part.letter } }
            : {}),
          label,
        }}
        wiring={false}
        chosen={undefined}
        onChoose={() => undefined}
        onJoin={() => undefined}
        onCancel={() => undefined}
      />
    </Stage>
  );
}

/** The smallest thing a part reads, for the parts that are read. */
const least = (p: OhmsLawPart) =>
  p === "ammeter" || p === "voltmeter"
    ? { least: t(`${P}.parts.${p}.leastCount`, { least: E[p].resolution, max: fullScale[p] }) }
    : p === "wire"
      ? { least: t(`${P}.parts.wire.leastCount`, { least: METRE_RULE.resolution }) }
      : {};

export const introduction: Introduction = {
  id: E.id,
  numbers: NUMBERS,
  parts: OHMS_LAW_APPARATUS.map((id) => ({
    ...least(id),
    id,
    letter: LETTERS[id],
    name: partName(id),
    what: t(`${P}.parts.${id}.what` as MessageKey, NUMBERS),
    handle: t(`${P}.parts.${id}.handle` as MessageKey),
    symbol: t(`${P}.parts.${id}.symbol` as MessageKey),
  })),
  controls: [
    // No further than the question goes: beyond it the current would pass the ammeter's scale.
    {
      id: "jockey",
      unit: "cm",
      min: 10,
      max: Math.max(...E.jockeyPositions) * 100,
      start: Math.min(...E.jockeyPositions) * 100,
      least: METRE_RULE.resolution,
      fine: 1,
      coarse: 10,
    },
  ],
  read: ({ jockey }) => {
    const { current, voltage } = meters(jockey!);
    return {
      shown: [
        { id: "current", value: current.toFixed(2), unit: "A" },
        { id: "voltage", value: voltage.toFixed(2), unit: "V" },
      ],
      note: "any",
      params: { pj: jockey!, current: current.toFixed(2), voltage: voltage.toFixed(2) },
    };
  },
  Bench,
  Look: ({ part, ...rest }) => <OhmsLawPartView part={part as OhmsLawPart} {...rest} />,
  Diagram: ({ part }) => <OhmsLawDiagram highlight={part as OhmsLawPart} letters={LETTERS} />,
  words: ["emf", "internal", "terminal"],
};
