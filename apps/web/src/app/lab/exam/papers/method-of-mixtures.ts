import {
  EXAM_MINUTES,
  markMixturesScript,
  methodOfMixtures,
  mixturesFollowUps,
} from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/method-of-mixtures-pages";
import { mixturesExamFacts } from "../../method-of-mixtures/exam-facts";
import { paperWords, type ExamPaper } from "../paper";

const words = paperWords("experiments.method-of-mixtures.exam");
const [first, ...others] = methodOfMixtures.volumes;

export const paper: ExamPaper = {
  id: "method-of-mixtures",
  title: t("experiments.method-of-mixtures.title"),
  question: words.question(EXAM_MINUTES, {
    first: first!,
    list: others.join(", "),
    hot: methodOfMixtures.hot.volume,
    hotT: methodOfMixtures.hot.temperature,
  }),
  mark: (attempt, events) => markMixturesScript(mixturesExamFacts(attempt, events)),
  itemText: words.itemText,
  lostText: words.lostText,
  followUps: words.followUps(mixturesFollowUps()),
};
