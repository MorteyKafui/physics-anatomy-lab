import { LOADER_BOB, LOADER_THREAD, LOADER_VIEWBOX } from "../loader-art";
import { cn } from "../lib/utils";

export interface LogoLoaderProps {
  /** What is loading, for screen readers ("Opening your attempt"). Not shown on screen. */
  label: string;
  /** Height of the drawing in pixels: 240 on a whole screen, 120 in a panel, unless given. */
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
 * coach warns about. The clamp and the cork are one shared image (loader.css), so
 * pages and scripts carry only the thread and the bob; it moves with no JavaScript, so it shows
 * before hydration. Reduced motion hangs the bob still.
 */
export function LogoLoader({
  label,
  fullScreen = false,
  size = fullScreen ? 240 : 120,
  className,
}: LogoLoaderProps) {
  const mark = (
    <span role="status" aria-live="polite" className="inline-flex">
      <svg
        viewBox={LOADER_VIEWBOX}
        aria-hidden
        // The kit's .iso-svg fills its box and shows what runs past it; the loader keeps its own
        // size and cuts the clamp's arm at its edge.
        style={{ width: Math.round((size * VB_W) / VB_H), height: size, overflow: "hidden" }}
        className="iso iso-svg pa-figure pa-loader-still"
      >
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
