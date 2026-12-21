"use client";
// The two lens practicals' Watch both (watch.tsx): the lab's own lens bench as it stood for the
// reading the mistake is worst in, beside the same bench done the right way. Where the image sat,
// how sharp it was and where the pin stood all come from the reading the lens model recorded
// (packages/experiments), never typed in.
import { LensFigure } from "@pa/apparatus/converging-lens-figure";
import {
  asLensReading,
  asPinsReading,
  convergingLens,
  type LensReading,
  type PinsReading,
} from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import type { ComponentProps } from "react";

import type { WatchFor } from "./watch";

/** Where the object's holder stands on the bench's rule, m, as the lab sets it. */
const OBJECT_AT = 0.1;
const msg = (key: string, params?: Record<string, string | number>) => t(key as MessageKey, params);
const num = (v: string | number | undefined) => Number(v ?? 0);
const worst = <R,>(rs: readonly R[], by: (r: R) => number) =>
  rs.reduce<R | undefined>((a, r) => (a === undefined || by(r) > by(a) ? r : a), undefined);

type Figure = Partial<ComponentProps<typeof LensFigure>>;

/** The screen method: the gauze, the lens and the screen. */
export const watchLens: WatchFor = (m, data) => {
  const readings = data.map(asLensReading).filter((r): r is LensReading => r !== undefined);
  const pick =
    m.rule === "lens-not-coaxial"
      ? worst(readings, (r) => Math.abs(r.offAxis))
      : m.rule === "lens-blurred-image"
        ? worst(readings, (r) => Math.abs(r.s - r.sharpestAt))
        : readings[0];
  if (!pick) return undefined;
  const lens = OBJECT_AT + pick.u / 100;
  const magnification = pick.sharpestAt / (pick.u / 100);
  const half = convergingLens.objectHalfHeight * magnification;
  const draw = (extra: Figure) => (
    <LensFigure
      parts={["rule", "raybox", "lens", "screen"]}
      at={{ raybox: OBJECT_AT, lens, screen: lens + pick.sharpestAt }}
      image={{ half, blur: 0, offset: 0 }}
      className="w-full"
      label={msg("review.any.watchFigure")}
      {...extra}
    />
  );
  const asRead = draw({
    at: { raybox: OBJECT_AT, lens, screen: lens + pick.s },
    gauze: pick.offAxis,
    image: { half, blur: pick.blur, offset: -magnification * pick.offAxis },
  });
  const P = "experiments.converging-lens.watch";
  switch (m.rule) {
    case "lens-read-from-edge":
      return {
        yours: {
          figure: draw({ wrong: ["lens", "screen"] }),
          caption: msg(`${P}.edge.yours`, { cm: num(m.params.cm) }),
        },
        right: { figure: draw({ marks: ["lens", "screen"] }), caption: msg(`${P}.edge.right`) },
      };
    case "lens-not-coaxial":
      return {
        yours: { figure: asRead, caption: msg(`${P}.axis.yours`, { mm: num(m.params.mm) }) },
        right: { figure: draw({}), caption: msg(`${P}.axis.right`) },
      };
    case "lens-blurred-image":
      return {
        yours: { figure: asRead, caption: msg(`${P}.blur.yours`, { cm: num(m.params.cm) }) },
        right: { figure: draw({}), caption: msg(`${P}.blur.right`) },
      };
    default:
      return undefined;
  }
};

/** The two pins: the object pin, the lens and the search pin. */
export const watchPins: WatchFor = (m, data) => {
  const readings = data.map(asPinsReading).filter((r): r is PinsReading => r !== undefined);
  const pick =
    m.rule === "pins-parallax-left"
      ? worst(readings, (r) => Math.abs(r.s - r.atOnAxis))
      : readings[0];
  if (!pick) return undefined;
  const lens = OBJECT_AT + pick.x / 100;
  const draw = (pin: number, extra: Figure) => (
    <LensFigure
      parts={["rule", "pin-object", "lens", "pin-search"]}
      at={{ "pin-object": OBJECT_AT, lens, "pin-search": lens + pin }}
      className="w-full"
      label={msg("review.any.watchFigure")}
      {...extra}
    />
  );
  const P = "experiments.converging-lens-pins.watch";
  switch (m.rule) {
    case "pins-read-from-edge":
      return {
        yours: {
          figure: draw(pick.s, { wrong: ["lens", "pin-search"] }),
          caption: msg(`${P}.edge.yours`, { cm: num(m.params.cm) }),
        },
        right: {
          figure: draw(pick.s, { marks: ["lens", "pin-search"] }),
          caption: msg(`${P}.edge.right`),
        },
      };
    case "pins-parallax-left":
      return {
        yours: {
          figure: draw(pick.s, {}),
          caption: msg(`${P}.parallax.yours`, { cm: num(m.params.cm) }),
        },
        right: { figure: draw(pick.atOnAxis, {}), caption: msg(`${P}.parallax.right`) },
      };
    default:
      return undefined;
  }
};
