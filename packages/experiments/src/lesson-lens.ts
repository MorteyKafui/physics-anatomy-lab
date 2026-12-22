// The lesson details (lesson.ts) for the converging lens, in their own module: its lab imports them by path.
import type { Lesson } from "./lesson";

export const LENS_LESSON: Lesson = {
  difficulty: "introductory",
  minutes: 35,
  goals: [
    { step: "measure", skill: "measurement" },
    { step: "tabulate", skill: "tabulation" },
    { step: "plot", skill: "graph" },
    { step: "analyse", skill: "analysis" },
  ],
};
