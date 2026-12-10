import { logo } from "../logo-paths";
import { cn } from "../lib/utils";

export interface LogoLoaderProps {
  /** What is loading, for screen readers ("Opening your attempt"). Not shown on screen. */
  label: string;
  /** Width and height of the mark in pixels. */
  size?: number;
  /** Fill the screen and centre the mark (a whole-page load), or sit inline in a panel. */
  fullScreen?: boolean;
  className?: string;
}

/**
 * The one loading state across the site: the pendulum P breathes while the bob swings a small
 * arc about the pivot, and a soft red-orange halo pulses behind it. Pure CSS, so it costs no
 * JavaScript and shows before hydration. Reduced motion stills it (styles.css).
 */
export function LogoLoader({ label, size = 56, fullScreen = false, className }: LogoLoaderProps) {
  const { x1, y1 } = logo.thread;
  const mark = (
    <span
      role="status"
      aria-live="polite"
      className="pa-loader relative inline-grid place-items-center"
    >
      <span aria-hidden className="pa-loader-halo absolute inset-[-40%]" />
      <svg
        width={size}
        height={size}
        viewBox={logo.viewBox}
        aria-hidden
        className="pa-loader-mark relative text-foreground"
      >
        <path d={logo.letter} fill="none" stroke="currentColor" strokeWidth={18} />
        <g className="pa-loader-swing" style={{ transformOrigin: `${x1}px ${y1}px` }}>
          <line {...logo.thread} stroke="currentColor" strokeWidth={5} />
          <circle {...logo.bob} fill={logo.bobColour} />
        </g>
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
  if (!fullScreen) return <span className={className}>{mark}</span>;
  return (
    <main
      aria-busy="true"
      className={cn("flex min-h-dvh items-center justify-center bg-background", className)}
    >
      {mark}
    </main>
  );
}
