import { LOADER_BOB, LOADER_THREAD, LOADER_VIEWBOX } from "../loader-art";
import { LOADERS } from "../loaders";
import { cn } from "../lib/utils";

export interface LogoLoaderProps {
  /**
   * The experiment or simulation that is opening, by its id: the loader is its own apparatus at
   * work. The pendulum's stands in for a page that is about none of them.
   */
  of?: string | undefined;
  /** What is loading, for screen readers ("Opening your attempt"). Not shown on screen. */
  label: string;
  /** Height of the drawing in pixels: 240 on a whole screen (300 for a bench), 120 in a panel. */
  size?: number;
  /** Fill the screen and centre the drawing (a whole-page load), or sit inline in a panel. */
  fullScreen?: boolean;
  className?: string;
}

const [, , VB_W, VB_H] = LOADER_VIEWBOX.split(" ").map(Number) as [number, number, number, number];

/**
 * An apparatus at work, as a small picture: the loader's own drawing, for a list of what can be
 * opened. It is already on the device, so it shows with no connection. Decorative: name it beside.
 */
export function ApparatusAtWork({ of, height }: { of: string; height: number }) {
  return (
    <span
      aria-hidden
      className="pa-loader max-w-full"
      data-loader={of}
      style={{ width: height * 1.4 }}
    >
      {/* What stands behind, what moves, and what stands in front. */}
      <i />
      <i />
      <i />
    </span>
  );
}

/**
 * The loading state across the site: the apparatus of what is opening, doing its own job (the
 * redesign plan; packages/apparatus/scripts/loaders.ts). It needs no script, so it is on screen
 * before the page's own code arrives, and reduced motion keeps it still. The pendulum's is the
 * lab's own pendulum, the clamp's
 * jaw, the split cork, the thread and the brass bob, cut from the Anatomy kit's drawing
 * (packages/apparatus/scripts/loader-art.ts). The bob swings 8° either side, under the 10° the
 * coach warns about. The clamp and the cork are one shared image (loader.css), so
 * pages and scripts carry only the thread and the bob; it moves with no JavaScript, so it shows
 * before hydration. Reduced motion hangs the bob still.
 */
export function LogoLoader({ of, label, fullScreen = false, size, className }: LogoLoaderProps) {
  const bench = of !== undefined && LOADERS.includes(of);
  const height = size ?? (fullScreen ? (bench ? 300 : 240) : 120);
  const mark = bench ? (
    <span role="status" aria-live="polite" className="inline-flex max-w-full">
      <ApparatusAtWork of={of} height={height} />
      <span className="sr-only">{label}</span>
    </span>
  ) : (
    <span role="status" aria-live="polite" className="inline-flex" data-loader="simple-pendulum">
      <svg
        viewBox={LOADER_VIEWBOX}
        aria-hidden
        // The kit's .iso-svg fills its box and shows what runs past it; the loader keeps its own
        // size and cuts the clamp's arm at its edge.
        style={{ width: Math.round((height * VB_W) / VB_H), height, overflow: "hidden" }}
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
