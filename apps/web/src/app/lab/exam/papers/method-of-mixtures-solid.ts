import { EXAM_MINUTES, hotSolid, markSolidScript, solidFollowUps } from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/method-of-mixtures-pages";
import { solidExamFacts } from "../../method-of-mixtures-solid/exam-facts";
import { paperWords, type ExamPaper } from "../paper";

const words = paperWords("experiments.method-of-mixtures-solid.exam");

export const paper: ExamPaper = {
  id: "method-of-mixtures-solid",
  title: t("experiments.method-of-mixtures-solid.title"),
  question: words.question(EXAM_MINUTES, {
    cc: hotSolid.given.calorimeter,
    cw: hotSolid.given.water,
  }),
  mark: (attempt, events) => markSolidScript(solidExamFacts(attempt, events)),
  itemText: words.itemText,
  lostText: words.lostText,
  followUps: words.followUps(solidFollowUps()),
};
