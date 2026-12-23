"use client";

// The two lens experiments' controls: a holder's place on the rule, and a height or the eye in
// millimetres from the axis.
import { t } from "@pa/i18n";
import { METRE_RULE } from "@pa/instruments";

import { lazyPanel } from "../lazy-panels";

const PreciseControl = lazyPanel(
  () => import("../precise-control").then((m) => m.PreciseControl),
  false,
);

export const cm = (m: number) => (m * 100).toFixed(1);
export const MM = 0.001;

/** The step button that brings a value toward a target: the large step while it is that far off. */
const toward = (from: number, to: number, fine: number, coarse: number) => {
  const d = to - from;
  if (Math.abs(d) < fine / 2) return undefined;
  return Math.sign(d) * (Math.abs(d) >= coarse - fine / 2 ? coarse : fine);
};

/** Where a holder stands on the metre rule, set in centimetres. */
export function HolderControl({
  part,
  at,
  cueTo,
  lit,
  onMove,
}: {
  part: "lens" | "screen" | "pin";
  /** Its place, m. */
  at: number;
  /** Where the coach wants it, m: the button that goes that way is lit. */
  cueTo: number | undefined;
  /** The ring round it while it is the one to move. */
  lit: object;
  onMove: (to: number) => void;
}) {
  return (
    <div {...lit} data-control={part}>
      <PreciseControl
        label={t(`experiments.lens.control.${part}`)}
        value={Number(cm(at))}
        unit="cm"
        min={1}
        max={99}
        leastCount={METRE_RULE.resolution}
        fine={METRE_RULE.resolution}
        coarse={1}
        cue={cueTo === undefined ? undefined : toward(Number(cm(at)), Number(cm(cueTo)), 0.1, 1)}
        onChange={(v) => onMove(v / 100)}
      />
    </div>
  );
}

/** A distance from the axis, set in millimetres; `cue` lights the way back to it. */
export function OffAxisControl({
  label,
  at,
  reach,
  cue,
  onMove,
}: {
  label: string;
  /** m */
  at: number;
  /** How far it goes either way, m. */
  reach: number;
  cue: boolean;
  onMove: (to: number) => void;
}) {
  const mm = Math.round(at / MM);
  return (
    <PreciseControl
      label={label}
      value={mm}
      unit="mm"
      min={-reach / MM}
      max={reach / MM}
      leastCount={1}
      fine={1}
      coarse={5}
      cue={cue ? toward(mm, 0, 1, 5) : undefined}
      onChange={(v) => onMove(Number((v * MM).toFixed(4)))}
    />
  );
}
