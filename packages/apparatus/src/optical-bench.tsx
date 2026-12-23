/**
 * What the eye sees through the lens in the two-pin experiment. It draws a given state and does no
 * physics: the caller passes how far apart the tips seem, from the model (packages/experiments).
 * Colours are the figure tones in packages/ui.
 */

const tone = (name: string) => `var(--pa-figure-${name})`;

export interface EyeViewProps {
  /**
   * How far the image's tip seems from the search pin's, seen from this place of the head: across,
   * in minutes of arc (positive when the image's tip is to the left), and up, in minutes of arc
   * (positive when the image's tip is above the pin's). Undefined when the image cannot be seen.
   */
  apart: { across: number; up: number } | undefined;
  label?: string;
  className?: string;
}

/** Px to a minute of arc in the eye view, as on the board, so a minute or two shows. */
const PX_PER_ARCMIN = 3;

/**
 * One view through the lens: the inverted image's tip, from above, and the search pin's tip, from
 * below, as the eye sees them from one place of the head.
 */
export function EyeView({ apart, label, className }: EyeViewProps) {
  // Far apart, the image's tip is kept at the edge of the view, so it still shows which way it is.
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const ix = clamp(48 - (apart?.across ?? 0) * PX_PER_ARCMIN, 10, 86);
  const iy = clamp(60 - (apart?.up ?? 0) * PX_PER_ARCMIN, 22, 108);
  return (
    <svg
      width={96}
      height={120}
      viewBox="0 0 96 120"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      <rect width={96} height={120} fill={tone("floor")} />
      <circle
        cx={48}
        cy={60}
        r={44}
        fill={tone("glass")}
        fillOpacity={0.12}
        stroke={tone("glass-edge")}
        strokeOpacity={0.5}
      />
      {apart && <line x1={ix} y1={16} x2={ix} y2={iy} stroke={tone("light")} strokeWidth={2.4} />}
      <line x1={48} y1={60} x2={48} y2={116} stroke={tone("thread")} strokeWidth={2.4} />
    </svg>
  );
}
