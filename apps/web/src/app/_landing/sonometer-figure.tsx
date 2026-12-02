import { t } from "@pa/i18n";
import "@pa/i18n/landing";

/**
 * The sonometer drawn with the Anatomy kit (packages/apparatus/figures/sonometer), at its
 * starting length. Interim: a still frame of the figure until the live figure the vibrating
 * string simulation builds is exported from @pa/apparatus; then this draws that, with the
 * bridge at `length` metres.
 */
export function SonometerFigure({ length: _length }: { length: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a fixed still; the live figure replaces it
    <img
      src="/simulations/vibrating-string.webp"
      alt={t("landing.sim.vibrating-string.alt")}
      width={1448}
      height={539}
      loading="lazy"
      decoding="async"
      className="block h-auto w-full bg-[var(--pa-ink-900)]"
    />
  );
}
