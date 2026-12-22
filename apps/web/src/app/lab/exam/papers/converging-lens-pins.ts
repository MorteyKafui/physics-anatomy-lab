import { EXAM_MINUTES, lensPins, pinsFollowUps, markPinsScript } from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/converging-lens-pages";
import { pinsExamFacts } from "../../converging-lens-pins/exam-facts";
import { paperWords, type ExamPaper } from "../paper";

const words = paperWords("experiments.converging-lens-pins.exam");
const [first, ...others] = lensPins.objectDistances;

export const paper: ExamPaper = {
  id: "converging-lens-pins",
  title: t("experiments.converging-lens-pins.title"),
  question: words.question(EXAM_MINUTES, {
    first: (first! * 100).toFixed(1),
    list: others.map((u) => (u * 100).toFixed(1)).join(", "),
  }),
  mark: (attempt, events) => markPinsScript(pinsExamFacts(attempt, events)),
  itemText: words.itemText,
  lostText: words.lostText,
  followUps: words.followUps(pinsFollowUps()),
};
