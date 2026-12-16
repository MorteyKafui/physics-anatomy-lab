import { LENS_VIEWBOX, LensFigure } from "@pa/apparatus/converging-lens-figure";

/**
 * The lens bench as the reports, snapshots and print sheets draw it: the same Anatomy figure as
 * the lab, with each holder where the student left it and the image the lens model put on the
 * screen. The figure does no physics: the numbers come in with the drawing's data.
 */

/** The figure's own size, for a frame that keeps its shape. */
export const LENS_DRAWING = { width: LENS_VIEWBOX.width, height: LENS_VIEWBOX.height };

export type LensDrawingData =
  | {
      kind: "optical";
      object: number;
      lens: number;
      screen: number;
      offAxis: number;
      objectHalfHeight: number;
      /** The image the model put on the screen: its sharpest place, size, blur and offset, m. */
      image: { at: number; magnification: number; blur?: number; offset?: number } | undefined;
    }
  | {
      kind: "pins";
      object: number;
      lens: number;
      pin: number;
      image: { at: number; magnification: number } | undefined;
    };

export function LensDrawing({
  d,
  place,
  label,
  className,
}: {
  d: LensDrawingData;
  place?: { x: number; y: number; width: number; height: number };
  label?: string;
  className?: string;
}) {
  const common = { ...(place ? { place } : {}), ...(label ? { label } : {}), className };
  if (d.kind === "pins")
    return (
      <LensFigure
        {...common}
        parts={["rule", "pin-object", "lens", "pin-search"]}
        at={{ "pin-object": d.object, lens: d.lens, "pin-search": d.pin }}
      />
    );
  return (
    <LensFigure
      {...common}
      parts={["rule", "raybox", "lens", "screen"]}
      at={{ raybox: d.object, lens: d.lens, screen: d.screen }}
      gauze={d.offAxis}
      image={
        d.image
          ? {
              half: d.objectHalfHeight * d.image.magnification,
              blur: d.image.blur ?? 0,
              offset: d.image.offset ?? 0,
            }
          : undefined
      }
    />
  );
}
