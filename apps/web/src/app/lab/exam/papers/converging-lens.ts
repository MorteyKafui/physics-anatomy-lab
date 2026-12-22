import { EXAM_MINUTES, convergingLens, lensFollowUps, markLensScript } from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/converging-lens-pages";
import { lensExamFacts } from "../../converging-lens/exam-facts";
import { paperWords, type ExamPaper } from "../paper";

const words = paperWords("experiments.converging-lens.exam");
const [first, ...others] = convergingLens.objectDistances;

export const paper: ExamPaper = {
  id: "converging-lens",
  title: t("experiments.converging-lens.title"),
  question: words.question(EXAM_MINUTES, {
    first: (first! * 100).toFixed(1),
    list: others.map((u) => (u * 100).toFixed(1)).join(", "),
  }),
  mark: (attempt, events) => markLensScript(lensExamFacts(attempt, events)),
  itemText: words.itemText,
  lostText: words.lostText,
  followUps: words.followUps(lensFollowUps()),
};
