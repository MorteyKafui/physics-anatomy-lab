"use client";

import { PENDULUM_BENCH_ART } from "./art/pendulum";
import { NotebookScreen } from "./notebook-screen";

/** The simple pendulum's notebook. */
export function PendulumNotebookScreen() {
  return <NotebookScreen art={PENDULUM_BENCH_ART} />;
}
