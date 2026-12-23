/** The same tokens as tokens.css, for canvas drawing, SVG export and tests. */

export const colour = {
  ink1000: "#0A0A0A",
  ink950: "#0D0D0D",
  ink900: "#111110",
  ink850: "#161616",
  ink800: "#1E1D1D",
  line: "#2A2928",
  lineStrong: "#3A3936",
  text: "#F2F0EA",
  textSoft: "#C9C6BF",
  textMuted: "#A3A19B",
  textFaint: "#8F8D88",
  paper: "#FBFBF6",
  paper2: "#F3F1E8",
  paperLine: "#E6E4DB",
  onPaper: "#141414",
  onPaperMuted: "#4A4843",
  accent: "#F0482A",
  accentSoft: "#FF8A6E",
} as const;

/** Quiet surfaces and status chips, for hover rows and the product demos. */
export const dashTone = {
  hover: "#1A1A19",
  quiet: "#55534F",
  axis: "#6B6963",
  chipRedBg: "#2A1414",
  chipAmberBg: "#22190A",
  chipAmberFg: "#F5C46B",
  chipVioletFg: "#B3A8FA",
  chipGreenBg: "#132111",
  chipGreenFg: "#8FD18A",
  chipGreyLine: "#2E2D2B",
} as const;

export type Topic =
  "mechanics" | "heat" | "light" | "waves" | "electricity" | "measurement" | "modern";

export const topicHue: Readonly<Record<Topic, string>> = {
  mechanics: "#F5A524",
  heat: "#FF7A3D",
  light: "#8B7CF6",
  waves: "#2EC4B6",
  electricity: "#3B82F6",
  measurement: "#6CC25A",
  modern: "#E64980",
};

/** Graph colours for the two export modes (decision D31). */
export const graphPalette = {
  colour: {
    gridMinor: "#CFE7C8",
    gridMajor: "#8FC98A",
    frame: "#4F8F4A",
    point: "#B86E00",
    fit: "#F0482A",
    triangle: "#6D5BD8",
    /** The sheet itself, and its numbers and labels, from the Table mockup. */
    paper: "#FFFFFF",
    label: "#3D3B37",
    mark: "#6B6963",
  },
  mono: {
    gridMinor: "#E3E3E3",
    gridMajor: "#BDBDBD",
    frame: "#555555",
    point: "#141414",
    fit: "#141414",
    triangle: "#141414",
    paper: "#FFFFFF",
    label: "#3D3B37",
    mark: "#6B6963",
  },
} as const;

/** Lyra: zero radius. Only physically round things use `round`. */
export const radius = { none: 0, round: 9999 } as const;

/**
 * Apparatus figure tones, from the approved lab mockup's bench drawing (Anatomy kit style:
 * muted solids, hairline edges, one lit part). Figures use these, never their own colours.
 */
export const figureTone = {
  floor: "#121211",
  floorLine: "#1F1E1D",
  floorEdge: "#2A2928",
  baseEdge: "#55534F",
  rod: "#8F8C86",
  clamp: "#5A5853",
  cork: "#B98B5E",
  corkEdge: "#8A6440",
  thread: "#E8E4DC",
  bobLight: "#FF9A80",
  dialRim: "#1E1D1D",
  ink: "#141414",
  // Circuits: leads are grey, and the ones from a + terminal red, as on school apparatus.
  lead: "#77746E",
  leadPlus: "#B8352A",
  // Glass, and the light through it.
  glass: "#6FA8C9",
  glassEdge: "#9CC6DD",
  light: "#FFD27A",
  wood: "#D9C48F",
  woodSide: "#A68F5C",
  lcd: "#B8C4A8",
  lcdInk: "#1D231A",
} as const;

/**
 * The same parts on paper (the Anatomy light theme): print sheets and the report. Light solids
 * with dark edges, so the drawing reads on white and photocopies in black and white.
 */
export const figureTonePaper: Record<keyof typeof figureTone, string> = {
  floor: "#FAFAF7",
  floorLine: "#E6E4DB",
  floorEdge: "#BDBAB1",
  baseEdge: "#77746E",
  rod: "#A3A19B",
  clamp: "#C9C6BF",
  cork: "#D9B98F",
  corkEdge: "#8A6440",
  thread: "#3D3B37",
  bobLight: "#FFD0C2",
  dialRim: "#3D3B37",
  ink: "#141414",
  lead: "#5A5853",
  leadPlus: "#B8352A",
  glass: "#BBD8E8",
  glassEdge: "#3E7090",
  light: "#C98A1A",
  wood: "#EFE2BC",
  woodSide: "#BFA874",
  lcd: "#DDE5D2",
  lcdInk: "#141414",
};
