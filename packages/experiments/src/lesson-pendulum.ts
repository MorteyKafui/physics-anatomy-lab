// The lesson details (lesson.ts) for the simple pendulum, in their own module: its lab imports them by path.
import type { Lesson } from "./lesson";

export const PENDULUM_LESSON: Lesson = {
  difficulty: "introductory",
  minutes: 30,
  goals: [
    { step: "build", skill: "apparatus" },
    { step: "measure", skill: "measurement" },
    { step: "plot", skill: "graph" },
    { step: "analyse", skill: "analysis" },
  ],
};
