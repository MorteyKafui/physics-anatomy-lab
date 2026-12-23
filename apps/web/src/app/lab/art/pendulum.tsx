import { BENCH_VIEWBOX, PendulumBench } from "@pa/apparatus";

import type { BenchArt } from "./types";

export const PENDULUM_BENCH_ART: BenchArt = {
  size: BENCH_VIEWBOX,
  reportWidth: 360,
  tall: true,
  draw: (d, place) =>
    d.kind === "bench" && (
      <svg {...place}>
        <PendulumBench
          angle={d.angle}
          stopwatchSeconds={d.stopwatch}
          length={d.length}
          assembly={d.assembly}
          letters={d.letters}
        />
      </svg>
    ),
};
