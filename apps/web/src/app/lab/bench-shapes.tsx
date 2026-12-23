"use client";
// The shape of each bench, known before its drawing has loaded, so what stands in for it is the
// same size and nothing under it moves when it arrives. test/bench-shapes.test.ts checks them
// against the drawings themselves.
import { t } from "@pa/i18n";
import { cn, LogoLoader } from "@pa/ui";
import { useContext } from "react";

import { LoaderOf } from "./loader-of";

export interface BenchShape {
  readonly width: number;
  readonly height: number;
  /** Narrower than this, px, the bench slides sideways, with a slider under it. */
  readonly least?: number;
  /** The slider's row, on the screens narrow enough to have it. */
  readonly slider?: string;
  /** On a phone it is never drawn wider than this. */
  readonly className?: string;
}

export const BENCH_SHAPES = {
  pendulum: { width: 520, height: 1020, className: "mx-auto max-w-[420px]" },
  "ohms-law": { width: 640, height: 366, least: 480, slider: "max-[511px]:block" },
  lens: { width: 640, height: 282, least: 560, slider: "max-[591px]:block" },
  mixtures: { width: 640, height: 344, least: 520, slider: "max-[551px]:block" },
} as const satisfies Record<string, BenchShape>;

/** Which bench an experiment stands on. */
export const benchShapeOf = (experiment: string): BenchShape =>
  experiment.startsWith("converging-lens")
    ? BENCH_SHAPES.lens
    : experiment.startsWith("method-of-mixtures")
      ? BENCH_SHAPES.mixtures
      : experiment === "ohms-law"
        ? BENCH_SHAPES["ohms-law"]
        : BENCH_SHAPES.pendulum;

/** The apparatus at work, in a space the size of the bench, its tools and its slider. */
export function BenchWaiting() {
  const of = useContext(LoaderOf);
  const shape = benchShapeOf(of ?? "");
  return (
    <div className="flex w-full flex-col gap-1.5 md:absolute md:inset-0 md:justify-center">
      <div className="relative overflow-hidden md:flex md:justify-center">
        <div
          aria-hidden
          className={cn("w-full md:hidden", shape.className)}
          style={{ minWidth: shape.least, aspectRatio: `${shape.width} / ${shape.height}` }}
        />
        <div className="absolute inset-0 flex items-center justify-center md:static">
          <LogoLoader of={of} size={110} label={t("lab.panelLoading")} />
        </div>
      </div>
      <div aria-hidden className="h-9 md:hidden" />
      {shape.slider && <div aria-hidden className={cn("hidden h-6 md:hidden!", shape.slider)} />}
    </div>
  );
}
