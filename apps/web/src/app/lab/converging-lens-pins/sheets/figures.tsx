"use client";

import { EMPTY_GRAPH } from "@pa/engine";
import type { PinsSheet } from "@pa/experiments";
import type { Ref } from "react";

import { GraphDrawing, graphView, graphViewBox } from "../../graph-sheet";
import { LENS_DRAWING, LensDrawing } from "../../lens/drawing";
import { type SheetTone, SHEET_GRAPH } from "../../sheets/figures";

/**
 * The two-pin print sheets' figures: the bench in its paper tones, with the parts at work lit and
 * the rest faded, and the graph of xy against (x + y) from the sheet's numbers. The image is where
 * the model puts it. One SVG each, drawn and printed alike.
 */

export const SHEET_PINS = { width: LENS_DRAWING.width, height: LENS_DRAWING.height };

/** Each part a step lights, as the figure names it: the eye and the light look through the lens, and the image is where the search pin finds it. */
const FIGURE_PART: Record<Part, string> = {
  "object-pin": "pin-object",
  lens: "lens",
  image: "pin-search",
  "search-pin": "pin-search",
  eye: "lens",
  light: "lens",
};

type Part = "object-pin" | "lens" | "image" | "search-pin" | "eye" | "light";

export interface PinsStep {
  id: "level" | "look" | "find" | "repeat" | "plot";
  focus?: readonly Part[];
  /** Where the search pin stands: at the image, or short of it. */
  pin?: "at" | "short";
}

/** The five steps, as the drawing's strip and the explainer show them. */
export const PINS_STEPS: readonly PinsStep[] = [
  { id: "level", focus: ["object-pin", "lens", "search-pin"], pin: "short" },
  { id: "look", focus: ["eye", "light", "image"], pin: "short" },
  { id: "find", focus: ["search-pin", "image"], pin: "at" },
  { id: "repeat", focus: ["lens", "search-pin"], pin: "at" },
  { id: "plot" },
];

/** The object pin stands at 10.0 cm on the rule, as in the lab. */
const OBJECT_AT = 0.1;

export function SheetPins({
  sheet,
  step,
  tone = "paper",
  ref,
}: {
  sheet: PinsSheet;
  step?: PinsStep;
  /** On paper (the PDF) or in the lab's colours (the revision sheet on screen). */
  tone?: SheetTone;
  ref?: Ref<SVGSVGElement>;
}) {
  const lit = step?.focus
    ? `[data-part]{opacity:.22}${step.focus.map((p) => `[data-part="${FIGURE_PART[p]}"]`).join(",")}{opacity:1}`
    : "";
  const first = sheet.points[0]!;
  const lens = OBJECT_AT + first.x;
  // Short of the image: the search pin a tenth of the way back towards the lens.
  const y = step?.pin === "short" ? first.y * 0.9 : first.y;
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      data-figure={tone}
      viewBox={`0 0 ${SHEET_PINS.width} ${SHEET_PINS.height}`}
      width={SHEET_PINS.width}
      height={SHEET_PINS.height}
      aria-hidden
    >
      {lit && <style>{lit}</style>}
      <rect width={SHEET_PINS.width} height={SHEET_PINS.height} fill="var(--pa-graph-paper)" />
      <LensDrawing
        place={{ x: 0, y: 0, ...SHEET_PINS }}
        d={{
          kind: "pins",
          object: OBJECT_AT,
          lens,
          pin: lens + y,
          image: { at: first.y, magnification: first.y / first.x },
        }}
      />
    </svg>
  );
}

/** xy against (x + y) at the four object distances, with its slope triangle, in black and white. */
export function SheetPinsGraph({ sheet, ref }: { sheet: PinsSheet; ref?: Ref<SVGSVGElement> }) {
  // In cm² and cm, as the table and the graph are headed.
  const data = sheet.points.map((p, i) => ({
    row: `r${i}`,
    x: (p.x + p.y) * 100,
    y: p.x * p.y * 1e4,
  }));
  const view = graphView(EMPTY_GRAPH, data, { x: "xPlusY", y: "xy" }, "draws");
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={graphViewBox(view.sheet)}
      width={SHEET_GRAPH.width}
      height={SHEET_GRAPH.height}
      fontFamily="var(--font-mono, ui-monospace, monospace)"
      aria-hidden
    >
      <GraphDrawing view={view} headings={{ x: "(x + y)/cm", y: "xy/cm²" }} mono mark={false} />
    </svg>
  );
}
