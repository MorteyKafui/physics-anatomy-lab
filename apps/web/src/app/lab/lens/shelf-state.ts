import type { LensPart } from "@pa/apparatus/converging-lens-figure";
import type { LensShelfDistractor } from "@pa/apparatus/converging-lens-shelf-art";
import { t, type MessageKey } from "@pa/i18n";

/**
 * What each lens experiment needs, its shelf and the letters keying its parts, kept apart from
 * their drawing so a lab can know where the student is without loading the art (the lab's
 * JavaScript budget). Both experiments share the bench, the lens and their words; each has its
 * own shelf, on which the other method's parts are among the things it does not need.
 */

export type LensMethod = "screen" | "pins";
export type LensShelfItem = LensPart | LensShelfDistractor;

/** Everything each experiment needs, in the order the part cards show it. */
export const LENS_APPARATUS: Record<LensMethod, readonly LensPart[]> = {
  screen: ["rule", "raybox", "lens", "screen"],
  pins: ["rule", "pin-object", "lens", "pin-search"],
};

/** Each shelf's order: fixed, so a student coming back finds things where they left them. */
export const LENS_SHELF: Record<LensMethod, readonly LensShelfItem[]> = {
  screen: ["lens", "mirror", "pin-object", "screen", "diverging", "rule", "prism", "raybox"],
  pins: ["pin-search", "screen", "lens", "diverging", "pin-object", "mirror", "raybox", "rule"],
};

/** The event each experiment records its shelf picks as. */
export const SHELF_EVENT: Record<LensMethod, string> = {
  screen: "converging-lens.shelf",
  pins: "converging-lens-pins.shelf",
};

const P = "experiments.lens";
export const isNeeded = (method: LensMethod, i: LensShelfItem): i is LensPart =>
  (LENS_APPARATUS[method] as readonly string[]).includes(i);
export const partName = (p: LensPart) => t(`${P}.parts.${p}.name` as MessageKey);
export const shelfName = (i: LensShelfItem) =>
  (["rule", "raybox", "lens", "screen", "pin-object", "pin-search"] as const).includes(
    i as LensPart,
  )
    ? partName(i as LensPart)
    : t(`${P}.shelf.${i}.name` as MessageKey);
/** Why a thing on the shelf is not for this experiment. */
export const notNeededWhy = (method: LensMethod, i: LensShelfItem) =>
  t(`${P}.shelf.${i}.why.${method}` as MessageKey);

/** The letter each part is keyed by, on the bench, the cards and the Labels key. */
export function lettersFor(method: LensMethod): Partial<Record<LensPart, string>> {
  return Object.fromEntries(
    LENS_APPARATUS[method].map((p, i) => [p, String.fromCharCode(65 + i)]),
  ) as Partial<Record<LensPart, string>>;
}

/** What the shelf events say: the parts picked so far, the last wrong pick if it was last, and whether building began. */
export function lensShelfState(
  method: LensMethod,
  events: readonly { kind: string; data: unknown }[],
) {
  const picked = new Set<LensPart>();
  let wrong: LensShelfItem | undefined;
  let finished = false;
  for (const e of events) {
    if (e.kind !== SHELF_EVENT[method]) continue;
    if ((e.data as { done?: boolean } | null)?.done) finished = true;
    const pick = (e.data as { pick?: string } | null)?.pick as LensShelfItem | undefined;
    if (!pick || !LENS_SHELF[method].includes(pick)) continue;
    if (isNeeded(method, pick)) {
      picked.add(pick);
      wrong = undefined;
    } else wrong = pick;
  }
  const all = LENS_APPARATUS[method].every((p) => picked.has(p));
  return { picked, wrong, all, done: all && finished };
}
