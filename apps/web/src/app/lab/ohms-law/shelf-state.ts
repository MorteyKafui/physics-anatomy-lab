import type { OhmsLawPart } from "@pa/apparatus/ohms-law-figure";
import type { OhmsLawShelfDistractor } from "@pa/apparatus/ohms-law-shelf-art";
import { t, type MessageKey } from "@pa/i18n";

/**
 * The Ohm's law shelf's state, kept apart from its drawing so the lab can know where the student
 * is without loading the shelf's art (the lab's JavaScript budget).
 */

/** Everything the practical needs, in the order the part cards show it. */
export const OHMS_LAW_APPARATUS = [
  "cells",
  "key",
  "resistor",
  "ammeter",
  "voltmeter",
  "wire",
  "jockey",
  "leads",
] as const satisfies readonly OhmsLawPart[];

export type OhmsShelfItem = OhmsLawPart | OhmsLawShelfDistractor;

/** The shelf's order: fixed, so a student coming back finds things where they left them. */
export const OHMS_SHELF: readonly OhmsShelfItem[] = [
  "ammeter",
  "rheostat",
  "cells",
  "leads",
  "galvanometer",
  "resistor",
  "wire",
  "bulb",
  "key",
  "voltmeter",
  "jockey",
];

const P = "experiments.ohms-law";
export const isNeeded = (i: OhmsShelfItem): i is OhmsLawPart =>
  (OHMS_LAW_APPARATUS as readonly string[]).includes(i);
export const partName = (p: OhmsLawPart) => t(`${P}.parts.${p}.name` as MessageKey);
export const shelfName = (i: OhmsShelfItem) =>
  isNeeded(i) ? partName(i) : t(`${P}.shelf.${i}.name` as MessageKey);

/** The letter each part is keyed by, on the bench, the diagram and the Labels key. */
export const LETTERS = Object.fromEntries(
  OHMS_LAW_APPARATUS.map((p, i) => [p, String.fromCharCode(65 + i)]),
) as Record<OhmsLawPart, string>;

/** What the shelf events say: the parts picked so far, the last wrong pick if it was last, and whether building began. */
export function ohmsShelfState(events: readonly { kind: string; data: unknown }[]) {
  const picked = new Set<OhmsLawPart>();
  let wrong: OhmsLawShelfDistractor | undefined;
  let finished = false;
  for (const e of events) {
    if (e.kind !== "ohms-law.shelf") continue;
    if ((e.data as { done?: boolean } | null)?.done) finished = true;
    const pick = (e.data as { pick?: string } | null)?.pick as OhmsShelfItem | undefined;
    if (!pick || !OHMS_SHELF.includes(pick)) continue;
    if (isNeeded(pick)) {
      picked.add(pick);
      wrong = undefined;
    } else wrong = pick;
  }
  const all = OHMS_LAW_APPARATUS.every((p) => picked.has(p));
  return { picked, wrong, all, done: all && finished };
}
