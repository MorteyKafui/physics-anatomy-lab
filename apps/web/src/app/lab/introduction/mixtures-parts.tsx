// What the two method of mixtures Introductions share: the parts, their words and their look, and
// how the thermometer's climb is told.
import { MixturesPartView, type MixturesPart } from "@pa/apparatus/mixtures-figure";
import { methodOfMixtures as E } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";

import {
  lettersFor,
  MIXTURES_APPARATUS,
  partName,
  type MixturesMethod,
} from "../mixtures/shelf-state";

import type { Introduction, IntroReading } from "./types";

const P = "experiments.mixtures";

export const mixturesParts = (
  method: MixturesMethod,
  numbers: Readonly<Record<string, string | number>>,
): Introduction["parts"] =>
  MIXTURES_APPARATUS[method].map((id) => ({
    id,
    letter: lettersFor(method)[id]!,
    name: partName(id),
    what: t(`${P}.parts.${id}.what` as MessageKey, numbers),
    handle: t(`${P}.parts.${id}.handle` as MessageKey, numbers),
    ...(id === "thermometer" || id === "cylinder" || id === "balance"
      ? { least: t(`${P}.parts.${id}.least`, numbers) }
      : {}),
    symbol: t(`${P}.parts.${id}.symbol` as MessageKey),
  }));

export const MixturesLook: Introduction["Look"] = ({ part, ...rest }) => (
  <MixturesPartView part={part as MixturesPart} {...rest} />
);

/** How far the stirrer is through its stroke: it works until the highest reading, then rests. */
export const stroke = (ran: number | undefined, until: number, time: number) =>
  ran === undefined || ran >= until ? 0 : (Math.sin(time * 6.25) + 1) / 2;

/** The thermometer now, and what it is doing: it rises to its highest, and the story stops there. */
export function climb(
  thermometer: number,
  ran: number | undefined,
  peak: { at: number; temperature: number },
  cold: number,
): IntroReading {
  const settled = ran !== undefined && ran >= peak.at;
  const temperature = (settled ? peak.temperature : thermometer).toFixed(1);
  return {
    shown: [
      { id: "thermometer", value: temperature, unit: "°C" },
      { id: "time", value: ran === undefined ? "–" : Math.min(ran, peak.at).toFixed(0), unit: "s" },
    ],
    note: ran === undefined ? "before" : settled ? "settled" : "rising",
    good: settled,
    params: {
      temperature,
      cold,
      room: E.room,
      peak: peak.temperature.toFixed(1),
      rise: (peak.temperature - E.room).toFixed(1),
    },
  };
}
