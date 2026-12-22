"use client";

import type { LensPart } from "@pa/apparatus/converging-lens-figure";
import { convergingLens as E, lensWorldFor, screenImage } from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/introduction/converging-lens";
import { METRE_RULE } from "@pa/instruments";

import { LensBenchStage, LensCloseUp } from "../lens/bench";
import { LENS_APPARATUS } from "../lens/shelf-state";
import { Stage } from "../stage";

import { LENS_NUMBERS, LensLook, lensParts } from "./lens-parts";
import type { IntroBenchProps, Introduction } from "./types";

const W = "intro.converging-lens";
const WORLD = lensWorldFor(E.lens.focalLength);
/** The lamp, m along the bench, and its distance from the lens: twice the focal length. */
const LAMP = 0.1;
const U = 2 * E.lens.focalLength;
const LENS = LAMP + U;

/** What the screen shows, v cm from the lens. The lamp is outside the focal length, so there is one. */
function picture(v: number) {
  const image = screenImage(WORLD, {
    object: LAMP,
    lens: LENS,
    screen: LENS + v / 100,
    offAxis: 0,
  });
  if (image.kind !== "image") throw new RangeError("the lamp is outside the focal length");
  return image;
}
const said = (sharp: boolean) => t(`${W}.try.picture.${sharp ? "sharp" : "blurred"}`);

function Bench({ values, part, quiet, label }: IntroBenchProps) {
  const v = values.screen!;
  const image = picture(v);
  const figure = {
    parts: LENS_APPARATUS.screen,
    at: { raybox: LAMP, lens: LENS, screen: LENS + v / 100 },
    gauze: 0,
    image: {
      half: E.objectHalfHeight * image.magnification,
      blur: image.blur,
      offset: image.offset,
    },
    ...(part ? { highlight: part.id as LensPart, letters: { [part.id]: part.letter } } : {}),
    label,
  };
  return (
    <Stage
      label={t("intro.stage")}
      closeUp={
        !quiet && (
          <LensCloseUp
            figure={figure}
            holders={["screen"]}
            caption={t(`${W}.closeUp`, { picture: said(image.sharp) })}
            className="w-full"
          />
        )
      }
    >
      <LensBenchStage figure={figure} />
    </Stage>
  );
}

export const introduction: Introduction = {
  id: E.id,
  numbers: { ...LENS_NUMBERS, u: Number((U * 100).toFixed(1)) },
  parts: lensParts("screen"),
  controls: [
    {
      id: "screen",
      unit: "cm",
      min: 15,
      max: 55,
      start: 36,
      least: METRE_RULE.resolution,
      fine: METRE_RULE.resolution,
      coarse: 1,
    },
  ],
  read: ({ screen }) => {
    const image = picture(screen!);
    return {
      shown: [{ id: "picture", value: said(image.sharp) }],
      note: image.sharp ? "sharp" : image.s < image.sharpestAt ? "near" : "far",
      good: image.sharp,
      params: { v: screen!, picture: said(image.sharp) },
    };
  },
  Bench,
  Look: LensLook,
  words: ["image", "u", "v", "f"],
};
