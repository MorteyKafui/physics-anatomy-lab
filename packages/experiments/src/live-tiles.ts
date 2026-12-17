/**
 * Live number tiles and What changed (design/mockups/LiveTiles.dc.html, approved 17 December
 * 2026): a row of tiles above the bench with the student's own last reading, and in the coach the
 * change from the reading before, with one plain sentence about the physics.
 *
 * Only the student's own readings, never the model's answer: a tile shows what was recorded, so a
 * length set but not yet timed shows nothing new until it is timed. Each practical gives its own
 * part (live-tiles-<practical>.ts), importing only its own reading parser, so a lab loads its own
 * part and no other.
 */
import type { Json } from "@pa/engine";

/** One number on a tile: the value in the unit shown, and how many decimal places to show. */
export interface LiveTile {
  readonly id: string;
  readonly value: number;
  readonly unit: string;
  readonly digits: number;
}

/** A sentence for What changed: its message key and the numbers it is filled in with. */
export interface LiveNote {
  readonly key: string;
  readonly params?: Readonly<Record<string, string | number>>;
}

/** A practical's own part. */
export interface LivePart<R> {
  readonly experiment: string;
  readonly parse: (r: { id: string; data: Json }) => R | undefined;
  /** The tiles for one reading; the first is the quantity the student sets. */
  readonly tiles: (r: R) => readonly LiveTile[];
  /** The settings the question asks for (lengths, places, distances), where it sets a number. */
  readonly target?: number;
  /** The sentence for a change from one reading to the next, the set quantity having moved. */
  readonly note: (before: R, after: R) => LiveNote;
}

/** One row of What changed: a quantity, as it was and as it is now. */
export interface LiveChange {
  readonly id: string;
  readonly from: LiveTile;
  readonly to: LiveTile;
}

export interface LiveReadings {
  /** The last reading's tiles; none until the first reading. */
  readonly tiles: readonly LiveTile[];
  /** The reading before's tiles, for the "was" under each tile. */
  readonly previous: readonly LiveTile[] | undefined;
  /** Readings taken, repeats included: each new one is said once. */
  readonly count: number;
  /** Settings measured so far (lengths, jockey places, distances), against the question's. */
  readonly settings: number;
  readonly target: number | undefined;
  /** What changed between the last two readings, quantity by quantity. */
  readonly changed: readonly LiveChange[];
  readonly note: LiveNote | undefined;
}

/** A tile's value as the screen shows it. */
export const liveShown = (t: LiveTile): string => t.value.toFixed(t.digits);

/** Two readings within this of each other are the same setting: a repeat, not a change. */
const SAME = 1e-9;

/** Everything the tiles and What changed show, from the attempt's readings in order. */
export function liveReadings<R>(
  part: LivePart<R>,
  readings: readonly { id: string; data: Json }[],
): LiveReadings {
  const parsed = readings.map(part.parse).filter((r): r is R => r !== undefined);
  const last = parsed.at(-1);
  const before = parsed.at(-2);
  const tiles = last ? part.tiles(last) : [];
  const previous = before ? part.tiles(before) : undefined;
  const changed = previous
    ? tiles.flatMap((to, i) => {
        const from = previous[i];
        return from && liveShown(from) !== liveShown(to) ? [{ id: to.id, from, to }] : [];
      })
    : [];
  let note: LiveNote | undefined;
  if (last && before && previous) {
    const set = Math.abs((tiles[0]?.value ?? 0) - (previous[0]?.value ?? 0)) > SAME;
    note = set ? part.note(before, last) : { key: "lab.live.why.repeat" };
  }
  const settings = new Set(parsed.map((r) => liveShown(part.tiles(r)[0]!))).size;
  return { tiles, previous, count: parsed.length, settings, target: part.target, changed, note };
}

/** A ratio as the sentences give it: × to two decimal places. */
export const times = (a: number, b: number) => (b / a).toFixed(2);
