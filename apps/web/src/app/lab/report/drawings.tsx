"use client";

import {
  BENCH_VIEWBOX,
  OHMS_LAW_VIEWBOX,
  OhmsLawFigure,
  OPTICAL_VIEWBOX,
  PendulumBench,
} from "@pa/apparatus";
import type { Ref } from "react";

import { graphBox, GraphDrawing, graphViewBox, type GraphView } from "../graph-sheet";
import { LENS_DRAWING, LensDrawing } from "../lens/drawing";
import { MIXTURES_DRAWING, MixturesDrawing } from "../mixtures/drawing";
import type { FigureScene } from "../snapshot-figure";

/**
 * The report's two figures as plain drawings, without the snapshot sheet around them: the report
 * gives each its own number and caption. The bench is in its paper tones, as a report prints it. One SVG each, so the screen shows them and the PDF and
 * Word files are made from them.
 */

export const BENCH_SIZE = {
  width: 360,
  height: (360 * BENCH_VIEWBOX.height) / BENCH_VIEWBOX.width,
};
export const CIRCUIT_SIZE = {
  width: 440,
  height: (440 * OHMS_LAW_VIEWBOX.height) / OHMS_LAW_VIEWBOX.width,
};
export const OPTICAL_SIZE = {
  width: 440,
  height: (440 * OPTICAL_VIEWBOX.height) / OPTICAL_VIEWBOX.width,
};
/** The lens bench (the Anatomy figure), as wide as the circuit. */
export const LENS_SIZE = {
  width: 440,
  height: (440 * LENS_DRAWING.height) / LENS_DRAWING.width,
};
/** The mixtures bench (the Anatomy figure), as wide as the circuit. */
export const MIXTURES_SIZE = {
  width: 440,
  height: (440 * MIXTURES_DRAWING.height) / MIXTURES_DRAWING.width,
};
/** The graph as the report prints it: about as large whichever way up its paper was. */
const graphSize = (view: GraphView) => {
  const box = graphBox(view.sheet);
  const width = view.sheet.landscape ? 440 : 400;
  return { width, height: (width * box.h) / box.w };
};

export function BenchDrawing({
  scene,
  label,
  ref,
}: {
  scene: FigureScene;
  label?: string;
  ref?: Ref<SVGSVGElement>;
}) {
  const d = scene.drawing;
  if (
    d.kind !== "bench" &&
    d.kind !== "circuit" &&
    d.kind !== "optical" &&
    d.kind !== "pins" &&
    d.kind !== "calorimeter" &&
    d.kind !== "hot-solid"
  )
    return null;
  const size =
    d.kind === "bench"
      ? BENCH_SIZE
      : d.kind === "optical" || d.kind === "pins"
        ? LENS_SIZE
        : d.kind === "calorimeter" || d.kind === "hot-solid"
          ? MIXTURES_SIZE
          : CIRCUIT_SIZE;
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      data-figure="paper"
      viewBox={`0 0 ${size.width} ${size.height}`}
      width={size.width}
      height={size.height}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="block h-auto max-w-full"
    >
      <rect width={size.width} height={size.height} fill="var(--pa-graph-paper)" />
      <svg x={0} y={0} width={size.width} height={size.height}>
        {d.kind === "bench" ? (
          <PendulumBench
            angle={d.angle}
            stopwatchSeconds={d.stopwatch}
            length={d.length}
            assembly={d.assembly}
            letters={d.letters}
          />
        ) : d.kind === "optical" ? (
          <LensDrawing d={d} place={{ x: 0, y: 0, ...LENS_SIZE }} />
        ) : d.kind === "hot-solid" || d.kind === "calorimeter" ? (
          <MixturesDrawing d={d} place={{ x: 0, y: 0, ...MIXTURES_SIZE }} />
        ) : d.kind === "pins" ? (
          <LensDrawing d={d} place={{ x: 0, y: 0, ...LENS_SIZE }} />
        ) : (
          <OhmsLawFigure
            leads={d.leads}
            keyClosed={false}
            jockey={d.jockey}
            wireLength={d.wireLength}
            ammeter={0}
            voltmeter={0}
            place={{ x: 0, y: 0, ...CIRCUIT_SIZE }}
          />
        )}
      </svg>
    </svg>
  );
}

export function GraphFigure({
  scene,
  mono,
  label,
  ref,
}: {
  scene: FigureScene;
  mono: boolean;
  label?: string;
  ref?: Ref<SVGSVGElement>;
}) {
  const d = scene.drawing;
  if (d.kind !== "graph") return null;
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={graphViewBox(d.view.sheet)}
      {...graphSize(d.view)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="block h-auto max-w-full"
      fontFamily="var(--font-mono, ui-monospace, monospace)"
    >
      <GraphDrawing view={d.view} headings={d.headings} mono={mono} mark={false} />
    </svg>
  );
}
