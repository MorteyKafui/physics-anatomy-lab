import { EXAM_MINUTES, markOhmsLawScript, ohmsLaw, ohmsLawFollowUps } from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/ohms-law-pages";
import { ohmsLawExamFacts } from "../../ohms-law/exam-facts";
import { paperWords, type ExamPaper } from "../paper";

const words = paperWords("experiments.ohms-law.exam");

export const paper: ExamPaper = {
  id: "ohms-law",
  title: t("experiments.ohms-law.title"),
  question: words.question(EXAM_MINUTES, {
    list: ohmsLaw.jockeyPositions.map((pj) => (pj * 100).toFixed(0)).join(", "),
  }),
  mark: (attempt, events) => markOhmsLawScript(ohmsLawExamFacts(attempt, events)),
  itemText: words.itemText,
  lostText: words.lostText,
  followUps: words.followUps(ohmsLawFollowUps()),
};
