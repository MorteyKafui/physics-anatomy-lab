// The lesson details (lesson.ts) for Ohm's law and the potentiometer, in their own module: its lab imports them by path.
import type { Lesson } from "./lesson";

export const OHMS_LAW_LESSON: Lesson = {
  difficulty: "intermediate",
  minutes: 40,
  goals: [
    { step: "build", skill: "apparatus" },
    { step: "measure", skill: "measurement" },
    { step: "plot", skill: "graph" },
    { step: "analyse", skill: "analysis" },
  ],
};
