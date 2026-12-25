import { solveBoard, visibleLight, type BoardPart } from "@pa/physics";

import { CircuitBench, placeOf, type CircuitBenchProps, type Piece } from "../../src/circuit-bench";
import { nothing, type Loader, type Mounted } from "./loader";

const LAMP = { volts: 6, amps: 0.06, temperature: 2300 };
/** The simulation's own opening circuit. */
const LAID: readonly (readonly [gap: string, kind: Piece["kind"]])[] = [
  ["h00", "cell"],
  ["h10", "cell"],
  ["h20", "cell"],
  ["h30", "cell"],
  ["v00", "link"],
  ["v01", "switch"],
  ["v40", "link"],
  ["v41", "link"],
  ["h02", "link"],
  ["h12", "lamp"],
  ["h22", "ammeter"],
  ["h32", "link"],
];

/** The bench with cells of `emf` volts: what the loader films is the lamp coming up. */
function Bench({ emf, ...rest }: Partial<CircuitBenchProps> & { emf: number }) {
  const solved = solveBoard(
    LAID.map(([id, kind]): BoardPart => {
      const { a, b } = placeOf(id);
      return kind === "cell"
        ? { kind, id, plus: a, minus: b, emf, internalResistance: 0.25 }
        : kind === "lamp"
          ? { kind, id, a, b, lamp: LAMP }
          : { kind: "resistor", id, a, b, ohms: kind === "ammeter" ? 0.2 : 0.005 };
    }),
  );
  const pieces = LAID.map(([gap, kind]): Piece => {
    const temperature = kind === "lamp" ? solved.temperature(gap) : 0;
    return {
      gap,
      kind,
      turned: false,
      open: false,
      blown: false,
      holds: "coin",
      ohms: 100,
      amps: solved.current(gap),
      temperature,
      light: temperature ? visibleLight(temperature, LAMP.temperature) : 0,
      shows: `${(Math.abs(solved.current(gap)) * 1e3).toFixed(0)} mA`,
    };
  });
  return <CircuitBench {...(rest as CircuitBenchProps)} pieces={pieces} />;
}

export const figure: Mounted = [
  Bench,
  {
    emf: 1.5,
    pick: null,
    holding: false,
    probes: null,
    volts: "",
    labels: false,
    group: null,
    letters: {},
    label: "",
    words: () => "",
    onPress: nothing,
    onRemove: nothing,
  },
];

export const loader: Loader = {
  // The switch, the lamp and the ammeter, close to, as the lamp comes up to full light and dies away.
  view: [110, 170, 330],
  scale: 1,
  frames: 8,
  sweep: ["emf", 0.3, 1.5],
  seconds: 1.8,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "circuit-bench/circuit-bench.css";
