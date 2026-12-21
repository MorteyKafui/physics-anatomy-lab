import { LOADER_BOB, LOADER_STILL, LOADER_THREAD, LOADER_VIEWBOX } from "../loader-art";
import { cn } from "../lib/utils";

export interface LogoLoaderProps {
  /** What is loading, for screen readers ("Opening your attempt"). Not shown on screen. */
  label: string;
  /** Height of the drawing in pixels. */
  size?: number;
  /** Fill the screen and centre the drawing (a whole-page load), or sit inline in a panel. */
  fullScreen?: boolean;
  className?: string;
}

const [, , VB_W, VB_H] = LOADER_VIEWBOX.split(" ").map(Number) as [number, number, number, number];

/**
 * The one loading state across the site (LessonDetails board): the lab's own pendulum, the clamp's
 * jaw, the split cork, the thread and the brass bob, cut from the Anatomy kit's drawing
 * (packages/apparatus/scripts/loader-art.ts). The bob swings 8° either side, under the 10° the
 * coach warns about. Pure SVG and CSS (loader.css), so it costs no JavaScript of its own and shows
 * before hydration. Reduced motion hangs the bob still.
 */
export function LogoLoader({ label, size = 120, fullScreen = false, className }: LogoLoaderProps) {
  const mark = (
    <span role="status" aria-live="polite" className="inline-flex">
      <svg
        viewBox={LOADER_VIEWBOX}
        aria-hidden
        // The kit's .iso-svg fills its box; the loader keeps its own size.
        style={{ width: Math.round((size * VB_W) / VB_H), height: size }}
        className="iso iso-svg pa-figure overflow-hidden"
      >
        <g dangerouslySetInnerHTML={{ __html: LOADER_STILL }} />
        <g
          data-material="thread"
          className="pa-loader-thread"
          dangerouslySetInnerHTML={{ __html: LOADER_THREAD }}
        />
        <g
          data-material="brass"
          className="pa-loader-bob pa-bob"
          dangerouslySetInnerHTML={{ __html: LOADER_BOB }}
        />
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
