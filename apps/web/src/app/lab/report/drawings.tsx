"use client";

import type { Ref } from "react";

import type { BenchArt } from "../art/types";
import { graphBox, GraphDrawing, graphViewBox, type GraphView } from "../graph-sheet";
import type { FigureScene } from "../snapshot-figure";

/**
 * The report's two figures as plain drawings, without the snapshot sheet around them: the report
 * gives each its own number and caption. The bench is in its paper tones, as a report prints it. One SVG each, so the screen shows them and the PDF and
 * Word files are made from them.
 */

/** The graph as the report prints it: about as large whichever way up its paper was. */
const graphSize = (view: GraphView) => {
  const box = graphBox(view.sheet);
  const width = view.sheet.landscape ? 440 : 400;
  return { width, height: (width * box.h) / box.w };
};

export function BenchDrawing({
  scene,
  art,
  label,
  ref,
}: {
  scene: FigureScene;
  /** How this experiment's bench is drawn. */
  art: BenchArt;
  label?: string;
  ref?: Ref<SVGSVGElement>;
}) {
  const d = scene.drawing;
  if (d.kind === "graph" || d.kind === "table") return null;
  const size = {
    width: art.reportWidth,
    height: (art.reportWidth * art.size.height) / art.size.width,
  };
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
      {art.draw(d, { x: 0, y: 0, ...size })}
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
