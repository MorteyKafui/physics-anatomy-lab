// The lesson details (lesson.ts) for the converging lens: two pins, in their own module: its lab imports them by path.
import type { Lesson } from "./lesson";

export const PINS_LESSON: Lesson = {
  difficulty: "intermediate",
  minutes: 35,
  goals: [
    { step: "measure", skill: "measurement" },
    { step: "plot", skill: "graph" },
    { step: "analyse", skill: "analysis" },
  ],
};
