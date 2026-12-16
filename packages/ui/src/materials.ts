/**
 * The real lab materials a figure can give its parts (materials.css has their tones). Real colour
 * is the default; `data-colour="line"` on <html> brings back the line drawing.
 */
export const MATERIALS = [
  "cast-iron",
  "chrome",
  "aluminium",
  "brass",
  "bench-wood",
  "box-wood",
  "rule",
  "black-iron",
  "black-plastic",
  "steel",
  "thread",
  "enamel",
  "red-plastic",
  "cell-jacket",
  "constantan",
  "glass",
  "screen-white",
  "lamp-glass",
  "cork",
  "copper",
  "felt",
  "flame",
  "lcd",
  "lead-red",
  "lead-black",
] as const;

/** Materials that colour lines only (a thread, a wire, a lead), not solids. */
export const LINE_MATERIALS: readonly Material[] = [
  "thread",
  "constantan",
  "lead-red",
  "lead-black",
];

export type Material = (typeof MATERIALS)[number];

/** How a figure is drawn: in real materials, or as the line drawing. */
export type FigureColour = "real" | "line";

/** Where the choice is kept on this device. */
export const FIGURE_COLOUR_KEY = "pa.figure-colour";

/** The choice kept on this device, read before the page paints (see the script in the layout). */
export function storedFigureColour(): FigureColour {
  try {
    return localStorage.getItem(FIGURE_COLOUR_KEY) === "line" ? "line" : "real";
  } catch {
    return "real";
  }
}

/** Draws every figure on the page in real colour or as the line drawing, and remembers it. */
export function setFigureColour(colour: FigureColour) {
  if (colour === "line") document.documentElement.dataset.colour = "line";
  else delete document.documentElement.dataset.colour;
  try {
    localStorage.setItem(FIGURE_COLOUR_KEY, colour);
  } catch {
    // Storage refused (private mode): the choice lasts for this page only.
  }
}
