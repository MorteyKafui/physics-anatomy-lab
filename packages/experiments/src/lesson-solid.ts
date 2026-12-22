// The lesson details (lesson.ts) for the method of mixtures: a hot solid, in their own module: its lab imports them by path.
import type { Lesson } from "./lesson";

export const SOLID_LESSON: Lesson = {
  difficulty: "advanced",
  minutes: 45,
  goals: [
    { step: "build", skill: "apparatus" },
    { step: "measure", skill: "measurement" },
    { step: "plot", skill: "graph" },
    { step: "analyse", skill: "analysis" },
  ],
};
