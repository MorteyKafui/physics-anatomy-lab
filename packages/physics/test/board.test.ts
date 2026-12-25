import { describe, expect, test } from "bun:test";

import fixture from "../../../validation/fixtures/board.json";
import { fusesThatMelt, lampAt, solveBoard, type BoardPart } from "../src";

const LAMP = fixture.lamp;
interface Raw {
  readonly id: string;
  readonly kind: string;
  readonly a?: string;
  readonly b?: string;
  readonly plus?: string;
  readonly minus?: string;
  readonly emf?: number;
  readonly internalResistance?: number;
  /** null for a gap. */
  readonly ohms?: number | null;
  readonly rating?: number;
}
const partOf = (p: Raw): BoardPart => {
  const { id } = p;
  if (p.kind === "cell")
    return {
      kind: "cell",
      id,
      plus: p.plus!,
      minus: p.minus!,
      emf: p.emf!,
      internalResistance: p.internalResistance!,
    };
  const ends = { id, a: p.a!, b: p.b! };
  if (p.kind === "lamp") return { kind: "lamp", ...ends, lamp: LAMP };
  if (p.kind === "fuse")
    return { kind: "fuse", ...ends, ohms: p.ohms!, rating: p.rating!, blown: false };
  return { kind: "resistor", ...ends, ohms: p.ohms ?? Infinity };
};
const cell = (id: string, plus: string, minus: string): BoardPart => ({
  kind: "cell",
  id,
  plus,
  minus,
  emf: 1.5,
  internalResistance: 0.25,
});

describe("a circuit built by hand", () => {
  test("agrees with Newton's method on Kirchhoff's current law on 40 random boards, fuses and all", () => {
    expect(fixture.boards.length).toBe(40);
    expect(fixture.boards.filter((b) => b.melted.length > 0).length).toBeGreaterThan(3);
    for (const board of fixture.boards) {
      const parts = (board.parts as readonly Raw[]).map(partOf);
      const melted = fusesThatMelt(parts).map((m) => m.id);
      expect(melted).toEqual(board.melted);
      const s = solveBoard(
        parts.map((p) => (p.kind === "fuse" && melted.includes(p.id) ? { ...p, blown: true } : p)),
      );
      for (const [id, i] of Object.entries<number>(board.currents))
        expect(Math.abs(s.current(id) - i), id).toBeLessThan(1e-8);
    }
  });

  test("a short circuit is held back by the cell alone: I = E ÷ r", () => {
    const s = solveBoard([
      cell("c", "p", "m"),
      { kind: "resistor", id: "wire", a: "p", b: "m", ohms: 1e-6 },
    ]);
    expect(s.current("wire")).toBeCloseTo(1.5 / 0.25, 4);
  });

  test("a cell turned round takes its push away from the others", () => {
    const ohms = { kind: "resistor", id: "r", a: "p", b: "z", ohms: 10 } as const;
    const s = solveBoard([cell("1", "p", "x"), cell("2", "x", "y"), cell("3", "z", "y"), ohms]);
    expect(s.current("r")).toBeCloseTo(1.5 / 10.75, 12);
    expect(s.current("3")).toBeCloseTo(-1.5 / 10.75, 12);
  });

  test("a lamp's filament is as hot as its own volts make it", () => {
    const s = solveBoard([
      cell("c", "p", "m"),
      { kind: "lamp", id: "l", a: "p", b: "m", lamp: LAMP },
    ]);
    const now = lampAt(LAMP, s.pd("p", "m"));
    expect(s.temperature("l")).toBeCloseTo(now.temperature, 6);
    expect(s.current("l")).toBeCloseTo(now.current, 10);
  });

  test("parts that are joined to no loop carry nothing, and a wire of no resistance is refused", () => {
    const s = solveBoard([
      cell("c", "p", "m"),
      { kind: "lamp", id: "l", a: "p", b: "x", lamp: LAMP },
      { kind: "resistor", id: "r", a: "far", b: "away", ohms: 10 },
    ]);
    expect([s.current("c"), s.current("l"), s.current("r"), s.pd("p", "far")]).toEqual([
      0, 0, 0, 0,
    ]);
    expect(() => solveBoard([{ kind: "resistor", id: "r", a: "p", b: "m", ohms: 0 }])).toThrow(
      RangeError,
    );
  });

  test("only the fuse that carries too much melts, and it saves the others", () => {
    const fuse = (id: string, a: string, b: string): BoardPart => ({
      kind: "fuse",
      id,
      a,
      b,
      ohms: 0.3,
      rating: 0.5,
      blown: false,
    });
    expect(fusesThatMelt([cell("c", "p", "m"), fuse("1", "p", "x"), fuse("2", "x", "m")])).toEqual([
      { id: "1", amps: expect.closeTo(1.5 / 0.85, 12) as unknown as number },
    ]);
  });
});
