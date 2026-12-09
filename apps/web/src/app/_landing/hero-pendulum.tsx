import { PENDULUM_ART, PENDULUM_CARD_VIEWBOX, PendulumBench } from "@pa/apparatus";
import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import type { CSSProperties } from "react";

/** A small swing, as the lab's first precaution asks (below about 10°), degrees. */
const AMPLITUDE_DEG = 6;
const C = PENDULUM_CARD_VIEWBOX;
const VIEW = `${C.x} ${C.y} ${C.width} ${C.height}`;
const [PIVOT_X, PIVOT_Y] = PENDULUM_ART.anchors.pivot!;

/**
 * The hero bench's simple pendulum, drawn with the Anatomy kit as the lab draws it, in the two
 * layers the lab itself uses. The still layer (the bench, stand, rule and stopwatch) is a picture
 * made from the figure (public/landing/hero-pendulum.webp, the README beside it says how); the
 * moving layer (the thread, the bob and the stopwatch's display) is drawn here, small, and swings
 * about the cork with a CSS animation at the model's half period for the length shown. So the
 * figure costs the first visit no JavaScript and adds almost nothing to the page's HTML (the
 * shell's 200 KB and the offline pack's 3 MB budgets). The bench pauses it off screen and stops it
 * in Lite mode and with reduced motion (landing.css).
 */
export function HeroPendulum({ length, period }: { length: number; period: number }) {
  return (
    <div
      data-figure="paper"
      role="img"
      aria-label={t("landing.bench.pendulum.figure")}
      className="pa-hero-pendulum"
      style={
        {
          "--pa-pivot": `${PIVOT_X}px ${PIVOT_Y}px`,
          "--pa-half-period": `${(period / 2).toFixed(3)}s`,
          "--pa-amplitude": `${AMPLITUDE_DEG}deg`,
          aspectRatio: `${C.width} / ${C.height}`,
        } as CSSProperties
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the figure's still layer, a fixed picture */}
      <img
        src="/landing/hero-pendulum.webp"
        alt=""
        width={C.width}
        height={C.height}
        decoding="async"
      />
      <PendulumBench angle={0} stopwatchSeconds={0} length={length} viewBox={VIEW} layer="moving" />
    </div>
  );
}
