"use client";

import type { LensPart } from "@pa/apparatus/converging-lens-figure";
import { EyeView } from "@pa/apparatus/optical-bench";
import {
  convergingLens as LENS,
  lensPins as E,
  lensWorldFor,
  pinsEyeView,
  pinsView,
} from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/introduction/converging-lens-pins";
import { METRE_RULE } from "@pa/instruments";

import { LensBenchStage } from "../lens/bench";
import { LENS_APPARATUS } from "../lens/shelf-state";
import { Stage } from "../stage";

import { LENS_NUMBERS, LensLook, lensParts } from "./lens-parts";
import type { IntroBenchProps, Introduction, Values } from "./types";

const W = "intro.converging-lens-pins";
const WORLD = lensWorldFor(LENS.lens.focalLength);
/** The first pin, m along the bench, and the lens twice its focal length away. */
const PIN = 0.1;
const LENS_AT = PIN + 2 * LENS.lens.focalLength;
/** How far the head moves either side, mm. */
const HEAD = E.view.head * 1000;

/** The bench, and what the eye sees from where it is. */
function look({ eye, pin }: Values) {
  const bench = {
    object: PIN,
    lens: LENS_AT,
    pin: LENS_AT + pin! / 100,
    objectTip: 0,
    pinTip: 0,
    eye: 0,
  };
  const view = pinsView(WORLD, bench);
  const seen = pinsEyeView(WORLD, bench, [eye! / HEAD])?.[0];
  if (view.kind !== "image" || !seen) throw new RangeError("the pin is outside the focal length");
  return { bench, view, seen, together: Math.abs(seen.across) <= 1 };
}
const said = (together: boolean) => t(`${W}.try.seen.${together ? "together" : "apart"}`);

function Bench({ values, part, quiet, label }: IntroBenchProps) {
  const { bench, seen, together } = look(values);
  return (
    <Stage
      label={t("intro.stage")}
      size="small"
      closeUp={
        !quiet && (
          <figure
            data-close-up="eye"
            className="flex flex-col gap-2 border border-border bg-surface p-3 [&>svg]:mx-auto [&>svg]:h-auto [&>svg]:w-full [&>svg]:max-w-40"
          >
            <EyeView
              apart={{ across: seen.across, up: seen.up }}
              label={t(`${W}.view`, { seen: said(together) })}
            />
            <figcaption className="text-xs text-muted-foreground">
              {t(`${W}.view`, { seen: said(together) })}
            </figcaption>
          </figure>
        )
      }
    >
      <LensBenchStage
        figure={{
          parts: LENS_APPARATUS.pins,
          at: { "pin-object": bench.object, lens: bench.lens, "pin-search": bench.pin },
          tips: { "pin-object": 0, "pin-search": 0 },
          ...(part ? { highlight: part.id as LensPart, letters: { [part.id]: part.letter } } : {}),
          label,
        }}
      />
    </Stage>
  );
}

export const introduction: Introduction = {
  id: E.id,
  numbers: LENS_NUMBERS,
  parts: lensParts("pins"),
  controls: [
    { id: "eye", unit: "mm", min: -HEAD, max: HEAD, start: 0, least: 0.5, fine: 0.5, coarse: 1 },
    {
      id: "pin",
      unit: "cm",
      min: 20,
      max: 45,
      start: 40,
      least: METRE_RULE.resolution,
      fine: METRE_RULE.resolution,
      coarse: 1,
    },
  ],
  read: (values) => {
    const { view, together } = look(values);
    return {
      shown: [{ id: "seen", value: said(together) }],
      note: view.clear ? "clear" : together ? "middle" : view.y < view.at ? "near" : "far",
      good: view.clear,
      params: { y: values.pin!, seen: said(together) },
    };
  },
  Bench,
  Look: LensLook,
  words: ["parallax", "image", "f"],
};
