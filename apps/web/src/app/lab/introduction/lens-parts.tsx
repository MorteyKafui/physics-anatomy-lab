// What the two lens Introductions share: the parts, their words and their look.
import { LensPartView, type LensPart } from "@pa/apparatus/converging-lens-figure";
import { convergingLens as E } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import { METRE_RULE } from "@pa/instruments";

import { LENS_APPARATUS, lettersFor, partName, type LensMethod } from "../lens/shelf-state";

import type { Introduction } from "./types";

const P = "experiments.lens";
const cm = (m: number) => Number((m * 100).toFixed(1));

export const LENS_NUMBERS = {
  f: cm(E.lens.focalLength),
  aperture: cm(E.lens.aperture),
  least: METRE_RULE.resolution,
  length: cm(E.benchLength),
  screen: cm(2 * E.screenHalfHeight),
  gauze: cm(2 * E.objectHalfHeight),
};

export const lensParts = (method: LensMethod): Introduction["parts"] =>
  LENS_APPARATUS[method].map((id) => ({
    id,
    letter: lettersFor(method)[id]!,
    name: partName(id),
    what: t(`${P}.parts.${id}.what` as MessageKey, LENS_NUMBERS),
    handle: t(`${P}.parts.${id}.handle` as MessageKey, LENS_NUMBERS),
    ...(id === "rule" ? { least: t(`${P}.parts.rule.least`, LENS_NUMBERS) } : {}),
    symbol: t(`${P}.parts.${id}.symbol` as MessageKey),
  }));

export const LensLook: Introduction["Look"] = ({ part, ...rest }) => (
  <LensPartView part={part as LensPart} {...rest} />
);
