// The lesson details (lesson.ts) for the method of mixtures, in their own module: its lab imports them by path.
import type { Lesson } from "./lesson";

export const WATER_LESSON: Lesson = {
  difficulty: "intermediate",
  minutes: 40,
  goals: [
    { step: "build", skill: "apparatus" },
    { step: "measure", skill: "measurement" },
    { step: "plot", skill: "graph" },
    { step: "analyse", skill: "analysis" },
  ],
};
