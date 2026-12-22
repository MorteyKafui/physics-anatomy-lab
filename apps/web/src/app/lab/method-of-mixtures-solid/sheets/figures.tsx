"use client";

import { EMPTY_GRAPH } from "@pa/engine";
import type { SolidSheet } from "@pa/experiments";
import type { Ref } from "react";

import { GraphDrawing, graphView, graphViewBox } from "../../graph-sheet";
import { type SheetTone, SHEET_GRAPH } from "../../sheets/figures";
import { MIXTURES_DRAWING, MixturesSheetDrawing, SHEET_PART } from "../../mixtures/drawing";

/**
 * The hot-solid print sheets' figures: the bench in its paper tones, with the parts at work lit and
 * the rest faded, and the graph of θ against t for copper from the sheet's numbers. One SVG each,
 * drawn and printed alike.
 */

export const SHEET_HOT_SOLID = { width: MIXTURES_DRAWING.width, height: MIXTURES_DRAWING.height };

type Part =
  "balance" | "beaker" | "solid" | "jacket" | "calorimeter" | "lid" | "stirrer" | "thermometer";

export interface SolidStep {
  id: "weigh" | "heat" | "move" | "read" | "plot";
  focus?: readonly Part[];
  /** Where the solid is. */
  at?: "beaker" | "air" | "calorimeter";
}

/** The five steps, as the drawing's strip and the explainer show them. */
export const SOLID_STEPS: readonly SolidStep[] = [
  { id: "weigh", focus: ["balance", "calorimeter"], at: "beaker" },
  { id: "heat", focus: ["beaker", "solid"], at: "beaker" },
  { id: "move", focus: ["solid", "lid"], at: "air" },
  { id: "read", focus: ["thermometer", "stirrer"], at: "calorimeter" },
  { id: "plot" },
];

export function SheetHotSolid({
  sheet,
  step,
  tone = "paper",
  ref,
}: {
  sheet: SolidSheet;
  step?: SolidStep;
  /** On paper (the PDF) or in the lab's colours (the revision sheet on screen). */
  tone?: SheetTone;
  ref?: Ref<SVGSVGElement>;
}) {
  const lit = step?.focus
    ? `[data-part]{opacity:.22}${step.focus.map((p) => `[data-part="${SHEET_PART[p]}"]`).join(",")}{opacity:1}`
    : "";
  const copper = sheet.metals[0]!;
  const at = step?.at ?? "calorimeter";
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      data-figure={tone}
      viewBox={`0 0 ${SHEET_HOT_SOLID.width} ${SHEET_HOT_SOLID.height}`}
      width={SHEET_HOT_SOLID.width}
      height={SHEET_HOT_SOLID.height}
      aria-hidden
    >
      {lit && <style>{lit}</style>}
      <rect
        width={SHEET_HOT_SOLID.width}
        height={SHEET_HOT_SOLID.height}
        fill="var(--pa-graph-paper)"
      />
      <MixturesSheetDrawing
        d={{
          kind: "hot-solid",
          balance: sheet.solid,
          water: sheet.water,
          covered: true,
          stirring: at === "calorimeter",
          thermometer: at === "calorimeter" ? Math.max(...copper.minutes) : sheet.room,
          at,
        }}
      />
    </svg>
  );
}

/** θ against t for copper, read every minute, in black and white. */
export function SheetSolidGraph({ sheet, ref }: { sheet: SolidSheet; ref?: Ref<SVGSVGElement> }) {
  const data = sheet.metals[0]!.minutes.map((y, i) => ({ row: `r${i}`, x: i, y }));
  const view = graphView(EMPTY_GRAPH, data, { x: "t", y: "theta" }, "draws", "points");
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
      <GraphDrawing view={view} headings={{ x: "t/min", y: "θ/°C" }} mono mark={false} />
    </svg>
  );
}
