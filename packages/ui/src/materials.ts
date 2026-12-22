/**
 * The real lab materials a figure can give its parts (materials.css has their tones). Every figure
 * is drawn in real colour (ADR 0055).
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
