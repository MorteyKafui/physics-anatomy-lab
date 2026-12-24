import { momentOf, restingTilt, rodSpin } from "@pa/physics";

import { METRE_RULE, RuleFigure, type RuleFigureProps } from "../../src/metre-rule";
import { nothing, type Loader, type Mounted } from "./loader";

const { wood, below, thread, long } = METRE_RULE;
const G = 9.80665;

/** The bench with the blue load at a mark: what the loader films is it sliding out until it balances. */
const Bench = ({
  blue,
  ...rest
}: Omit<RuleFigureProps, "loads" | "rest" | "moments" | "own"> & { blue: number }) => {
  const loads = [
    { grams: 100, at: 30 },
    { grams: 50, at: blue },
    { grams: 0, at: 60 },
  ] as const;
  const bodies = [
    ...loads.map((l) => ({ mass: l.grams / 1000, at: (l.at - 50) / 100, below: thread })),
    { mass: wood, at: 0, below, spin: rodSpin(wood, long) },
  ];
  const [a, b, c, own] = bodies.map((h) => momentOf(h, G) * 100) as [
    number,
    number,
    number,
    number,
  ];
  return (
    <RuleFigure
      {...rest}
      loads={loads}
      moments={[a, b, c]}
      own={{ weight: wood * G, moment: own }}
      rest={restingTilt(bodies)}
    />
  );
};

export const figure: Mounted = [
  Bench,
  {
    blue: 90,
    kind: "plain",
    pivot: 50,
    weights: [0.1 * G, 0.05 * G, 0],
    centre: 50,
    advance: (t: unknown) => t,
    pushes: 0,
    paused: true,
    // Drawn at rest, wherever that is.
    still: true,
    layers: { distances: true, moments: false, weights: false, labels: false },
    pick: null,
    letters: {},
    label: "",
    names: ["", "", "", ""],
    words: ["", "", "", ""],
    limits: { pivot: [10, 90], load: [1, 99] },
    onPivot: nothing,
    onLoad: nothing,
  },
];

export const loader: Loader = {
  // The whole rule on its stand, as the blue load slides out and it comes level.
  view: [40, 30, 640],
  scale: 1,
  frames: 8,
  sweep: ["blue", 88, 90],
  seconds: 1.8,
  back: true,
};

/** The figure's own stylesheet, in packages/apparatus/src. */
export const css = "metre-rule/metre-rule.css";
