/** The board's posts and the gaps between them, and what can bridge a gap. */
import { CIRCUIT_ART as ART } from "./art";

export const COLS = ART.cols;
export const ROWS = ART.rows;

/** What is in the box of parts. */
export const PART_KINDS = [
  "cell",
  "link",
  "lamp",
  "switch",
  "resistor",
  "variable",
  "ammeter",
  "fuse",
  "test",
] as const;
export type PartKind = (typeof PART_KINDS)[number];

/** A gap: "h12" goes to the right from post 1 of row 2, "v12" toward the viewer from it. */
export type Gap = string;
/** A post, by its place in its row and its row: "12". */
export type Post = string;

export interface Place {
  readonly across: boolean;
  readonly column: number;
  readonly row: number;
  /** Its two posts: the left or the farther one first. */
  readonly a: Post;
  readonly b: Post;
}

export const GAPS: readonly Gap[] = Array.from({ length: ROWS * COLS }, (_, i) => {
  const [c, r] = [i % COLS, Math.floor(i / COLS)];
  return [...(c < COLS - 1 ? [`h${c}${r}`] : []), ...(r < ROWS - 1 ? [`v${c}${r}`] : [])];
}).flat();

export function placeOf(gap: Gap): Place {
  const across = gap[0] === "h";
  const [column, row] = [Number(gap[1]), Number(gap[2])];
  return {
    across,
    column,
    row,
    a: `${column}${row}`,
    b: across ? `${column + 1}${row}` : `${column}${row + 1}`,
  };
}

/** What the drawings need to know of a part on the board. */
export interface Piece {
  readonly gap: Gap;
  readonly kind: PartKind;
  /** A cell the other way round: its plus is at the second post. */
  readonly turned: boolean;
  /** A switch that is open. */
  readonly open: boolean;
  /** A fuse that has melted. */
  readonly blown: boolean;
  /** What the test clips hold. */
  readonly holds: "coin" | "plastic";
  /** A resistor's value; undefined where it is not marked. */
  readonly ohms: number | undefined;
  /** From its first post to its second, A. */
  readonly amps: number;
  /** A lamp's light, as a share of its full light, and its filament's temperature, K. */
  readonly light: number;
  readonly temperature: number;
  /** Its number, as the bench and the diagram show it: "60 mA", "100 Ω". */
  readonly shows: string;
}

/** The way an arrow key goes from one gap to the next: the nearest one on that side. */
export function gapToward(from: Gap, [dx, dy]: readonly [number, number]): Gap {
  const middle = (g: Gap) => {
    const p = placeOf(g);
    return [p.column + (p.across ? 0.5 : 0), p.row + (p.across ? 0 : 0.5)] as const;
  };
  const [x, y] = middle(from);
  let best = from;
  let least = Infinity;
  for (const g of GAPS) {
    const [u, v] = middle(g);
    const along = (u - x) * dx + (v - y) * dy;
    const off = Math.abs((u - x) * dy) + Math.abs((v - y) * dx);
    // Half a step at least, and what is straight ahead before what is to the side.
    if (along < 0.25 || g === from) continue;
    const far = along + 2 * off;
    if (far < least) [best, least] = [g, far];
  }
  return best;
}
