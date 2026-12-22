// The page the loader script (loaders.ts) photographs: each experiment's and simulation's own
// figure, mounted in a real browser because the simulations' are drawn by it.
import {
  convergingLens,
  correctLensBench,
  correctPinsBench,
  hotSolid,
  lensPins,
  lensWorld,
  methodOfMixtures,
  screenImage,
} from "@pa/experiments";
import { createElement, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

import { LensFigure } from "../src/converging-lens-figure";
import { HelmholtzFigure } from "../src/helmholtz";
import { MixturesFigure } from "../src/mixtures-figure";
import { OhmsLawFigure } from "../src/ohms-law-figure";
import { ResonanceTubeFigure } from "../src/resonance-tube";
import { SonometerFigure } from "../src/sonometer";

const nothing = () => {};
const world = lensWorld(1);
const bench = correctLensBench(world, convergingLens.objectDistances[0]!);
const image = screenImage(world, bench);
const pins = correctPinsBench(world, lensPins.objectDistances[0]!);
const still = { paused: false, pick: null, letters: {}, still: false, label: "", valueText: "" };

/** Each figure as its loader shows it, at the lab's or the simulation's own starting set-up. */
const FIGURES: Record<string, readonly [unknown, Record<string, unknown>]> = {
  "ohms-law": [
    OhmsLawFigure,
    // No leads: one joined to the jockey would have to stretch as it moves. The jockey is lifted:
    // sliding it along the wire is the mistake the lab warns about.
    { leads: [], jockey: { at: 0.45, pressed: false } },
  ],
  "converging-lens": [
    LensFigure,
    {
      parts: ["rule", "raybox", "lens", "screen"],
      at: { raybox: bench.object, lens: bench.lens, screen: bench.screen },
      image:
        image.kind === "image"
          ? { half: convergingLens.objectHalfHeight * image.magnification, blur: 0, offset: 0 }
          : undefined,
    },
  ],
  "converging-lens-pins": [
    LensFigure,
    {
      parts: ["rule", "pin-object", "lens", "pin-search"],
      at: { "pin-object": pins.object, lens: pins.lens, "pin-search": pins.pin },
    },
  ],
  "method-of-mixtures": [
    MixturesFigure,
    {
      parts: ["calorimeter", "thermometer", "stirrer"],
      water: { calorimeter: 90, beaker: 0 },
      thermometer: methodOfMixtures.room,
      covered: true,
      stroke: 0,
    },
  ],
  "method-of-mixtures-solid": [
    MixturesFigure,
    {
      parts: ["block", "beaker", "tripod", "burner"],
      water: { calorimeter: hotSolid.water, beaker: 120 },
      thermometer: methodOfMixtures.room,
      covered: true,
      block: "beaker",
      flame: true,
    },
  ],
  "vibrating-string": [
    SonometerFigure,
    {
      ...still,
      mu: 0.000605,
      load: 2.5,
      length: 0.39,
      fork: 256,
      rate: 0.001,
      layers: { enlarged: true, nodes: false, travelling: false, labels: false },
      strikes: 0,
      plucks: 0,
      onLength: nothing,
      onStrike: nothing,
    },
  ],
  "resonance-tube": [
    ResonanceTubeFigure,
    {
      ...still,
      still: true,
      airColumn: 0.16,
      fork: 512,
      temperatureC: 28,
      rate: 0.001,
      layers: { wave: false, air: false, nodes: false, endCorrection: false, labels: false },
      strikes: 0,
      onAirColumn: nothing,
      onStrike: nothing,
    },
  ],
  "helmholtz-resonator": [
    HelmholtzFigure,
    {
      ...still,
      water: 100,
      frequency: 178,
      temperatureC: 28,
      rate: 0.001,
      layers: { spring: false, plug: true, labels: false },
      onFrequency: nothing,
      onWater: nothing,
      onPlay: nothing,
    },
  ],
};

Object.assign(globalThis, {
  /** Mounts a figure and returns what draws it again with some settings changed. */
  mountFigure(id: string, el: HTMLElement) {
    const [figure, first] = FIGURES[id]!;
    const root = createRoot(el);
    let props = first;
    const draw = () => flushSync(() => root.render(createElement(figure as ComponentType, props)));
    draw();
    return (next: Record<string, unknown>) => {
      props = { ...props, ...next };
      draw();
    };
  },
});
