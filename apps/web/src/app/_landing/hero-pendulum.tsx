import { PENDULUM_ART, PENDULUM_CARD_VIEWBOX, PendulumBench } from "@pa/apparatus";
import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import type { CSSProperties } from "react";

/** A small swing, as the lab's first precaution asks (below about 10°), degrees. */
const AMPLITUDE_DEG = 6;
const CROP = PENDULUM_CARD_VIEWBOX;
const VIEW = `${CROP.x} ${CROP.y} ${CROP.width} ${CROP.height}`;
const [PIVOT_X, PIVOT_Y] = PENDULUM_ART.anchors.pivot!;

/**
 * The hero bench's simple pendulum, drawn with the Anatomy kit (packages/apparatus, as the lab
 * draws it) and rendered on the server, so the drawing costs the page no JavaScript (the shell's
 * 200 KB budget). The thread and bob swing about the cork with a CSS animation whose half period
 * is the model's for the length shown; the bench stops it off screen, in Lite mode and with
 * reduced motion (landing.css).
 */
export function HeroPendulum({ length, period }: { length: number; period: number }) {
  return (
    <div
      data-figure="paper"
      className="pa-hero-pendulum mx-auto w-full"
      style={
        {
          "--pa-pivot": `${PIVOT_X}px ${PIVOT_Y}px`,
          "--pa-half-period": `${(period / 2).toFixed(3)}s`,
          "--pa-amplitude": `${AMPLITUDE_DEG}deg`,
        } as CSSProperties
      }
    >
      <PendulumBench
        angle={0}
        stopwatchSeconds={0}
        length={length}
        viewBox={VIEW}
        label={t("landing.bench.pendulum.figure")}
      />
    </div>
  );
}
