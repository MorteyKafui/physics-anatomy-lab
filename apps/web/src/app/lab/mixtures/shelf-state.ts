import type { MixturesPart } from "@pa/apparatus/mixtures-figure";
import type { MixturesShelfDistractor } from "@pa/apparatus/mixtures-shelf-art";
import { t, type MessageKey } from "@pa/i18n";

/**
 * What each method of mixtures experiment needs, its shelf and the letters keying its parts, kept
 * apart from their drawing so a lab can know where the student is without loading the art (the
 * lab's JavaScript budget). Both experiments share the calorimeter, the beaker and burner and their
 * words; each has its own shelf, on which the other method's parts are among the things it does
 * not need.
 */

export type MixturesMethod = "water" | "solid";
export type MixturesShelfItem = MixturesPart | MixturesShelfDistractor;

/** Everything each experiment needs, in the order the part cards show it. */
export const MIXTURES_APPARATUS: Record<MixturesMethod, readonly MixturesPart[]> = {
  water: ["calorimeter", "thermometer", "stirrer", "cylinder", "beaker", "tripod", "burner"],
  solid: [
    "balance",
    "block",
    "beaker",
    "tripod",
    "burner",
    "calorimeter",
    "thermometer",
    "stirrer",
  ],
};

/** Each shelf's order: fixed, so a student coming back finds things where they left them. */
export const MIXTURES_SHELF: Record<MixturesMethod, readonly MixturesShelfItem[]> = {
  water: [
    "beaker",
    "polystyrene-cup",
    "thermometer",
    "balance",
    "calorimeter",
    "test-tube",
    "burner",
    "stirrer",
    "spring-balance",
    "cylinder",
    "tripod",
    "block",
  ],
  solid: [
    "block",
    "polystyrene-cup",
    "thermometer",
    "cylinder",
    "calorimeter",
    "test-tube",
    "burner",
    "stirrer",
    "spring-balance",
    "balance",
    "tripod",
    "beaker",
  ],
};

/** The event each experiment records its shelf picks as. */
export const SHELF_EVENT: Record<MixturesMethod, string> = {
  water: "method-of-mixtures.shelf",
  solid: "method-of-mixtures-solid.shelf",
};

const P = "experiments.mixtures";
const PARTS: readonly string[] = [
  "calorimeter",
  "thermometer",
  "stirrer",
  "beaker",
  "tripod",
  "burner",
  "cylinder",
  "balance",
  "block",
];
export const isNeeded = (method: MixturesMethod, i: MixturesShelfItem): i is MixturesPart =>
  (MIXTURES_APPARATUS[method] as readonly string[]).includes(i);
export const partName = (p: MixturesPart) => t(`${P}.parts.${p}.name` as MessageKey);
export const shelfName = (i: MixturesShelfItem) =>
  PARTS.includes(i) ? partName(i as MixturesPart) : t(`${P}.shelf.${i}.name` as MessageKey);
/** Why a thing on the shelf is not for this experiment. */
export const notNeededWhy = (method: MixturesMethod, i: MixturesShelfItem) =>
  t(`${P}.shelf.${i}.why.${method}` as MessageKey);

/** The letter each part is keyed by, on the bench, the cards and the Labels key. */
export function lettersFor(method: MixturesMethod): Partial<Record<MixturesPart, string>> {
  return Object.fromEntries(
    MIXTURES_APPARATUS[method].map((p, i) => [p, String.fromCharCode(65 + i)]),
  ) as Partial<Record<MixturesPart, string>>;
}

/** What the shelf events say: the parts picked so far, the last wrong pick if it was last, and whether building began. */
export function mixturesShelfState(
  method: MixturesMethod,
  events: readonly { kind: string; data: unknown }[],
) {
  const picked = new Set<MixturesPart>();
  let wrong: MixturesShelfItem | undefined;
  let finished = false;
  for (const e of events) {
    if (e.kind !== SHELF_EVENT[method]) continue;
    if ((e.data as { done?: boolean } | null)?.done) finished = true;
    const pick = (e.data as { pick?: string } | null)?.pick as MixturesShelfItem | undefined;
    if (!pick || !MIXTURES_SHELF[method].includes(pick)) continue;
    if (isNeeded(method, pick)) {
      picked.add(pick);
      wrong = undefined;
    } else wrong = pick;
  }
  const all = MIXTURES_APPARATUS[method].every((p) => picked.has(p));
  return { picked, wrong, all, done: all && finished };
}
