import {
  MIXTURES_VIEWBOX,
  MixturesFigure,
  type BlockPlace,
  type MixturesPart,
} from "@pa/apparatus/mixtures-figure";
import { useSyncExternalStore } from "react";

import { MIXTURES_APPARATUS } from "./shelf-state";

/**
 * The mixtures bench as the reports, snapshots and print sheets draw it: the same Anatomy figure
 * as the lab, with the water, the lid, the block and the thermometer where the student left them.
 * The figure does no physics: every number comes in with the drawing's data.
 */

/** The figure's own size, for a frame that keeps its shape. */
export const MIXTURES_DRAWING = { width: MIXTURES_VIEWBOX.width, height: MIXTURES_VIEWBOX.height };

export type MixturesDrawingData =
  | {
      /** The method of mixtures: cold water in the calorimeter, hot in the beaker, cm³ and °C. */
      kind: "calorimeter";
      water: number;
      beaker?: number;
      covered: boolean;
      stirring: boolean;
      thermometer: number;
    }
  | {
      /** The method of mixtures with a hot solid: where the solid is, the balance's reading, g. */
      kind: "hot-solid";
      balance: number | undefined;
      water: number;
      covered: boolean;
      stirring: boolean;
      thermometer: number;
      at?: BlockPlace;
    };

/**
 * The paper sheets name the parts at work in their own words; each is one of the figure's parts
 * (the lagging and the lid belong to the calorimeter, the solid is the block).
 */
export const SHEET_PART: Record<string, MixturesPart> = {
  jacket: "calorimeter",
  calorimeter: "calorimeter",
  lid: "calorimeter",
  stirrer: "stirrer",
  thermometer: "thermometer",
  beaker: "beaker",
  balance: "balance",
  solid: "block",
};

export function MixturesDrawing({
  d,
  place,
  label,
  className,
}: {
  d: MixturesDrawingData;
  place?: { x: number; y: number; width: number; height: number };
  label?: string;
  className?: string;
}) {
  const common = {
    ...(place ? { place } : {}),
    ...(label ? { label } : {}),
    className,
    covered: d.covered,
    stroke: d.stirring ? 0.5 : 0,
    thermometer: d.thermometer,
  };
  if (d.kind === "hot-solid") {
    const at = d.at ?? "calorimeter";
    return (
      <MixturesFigure
        {...common}
        parts={MIXTURES_APPARATUS.solid}
        // The boiling water as the lab draws it, a little lower once the solid is out.
        water={{ calorimeter: d.water, beaker: at === "beaker" ? 120 : 110 }}
        block={at}
        display={d.balance === undefined ? "0.0" : d.balance.toFixed(1)}
        flame={at === "beaker"}
      />
    );
  }
  return (
    <MixturesFigure
      {...common}
      parts={MIXTURES_APPARATUS.water}
      water={{ calorimeter: d.water, beaker: d.beaker ?? 0 }}
      flame={(d.beaker ?? 0) > 0}
    />
  );
}

const never = () => () => {};

/**
 * The drawing on a print sheet, drawn in the browser once the page has loaded: a sheet shows it
 * several times, and the figure travels once in the shared script rather than again in the sheet's
 * HTML (e2e performance.spec.ts, the offline pack's budget). Printing and the PDF come after.
 */
export function MixturesSheetDrawing(props: Parameters<typeof MixturesDrawing>[0]) {
  const shown = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return shown ? <MixturesDrawing {...props} /> : null;
}
