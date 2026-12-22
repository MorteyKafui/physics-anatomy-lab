import { EXAM_MINUTES, followUps, markScript, simplePendulum } from "@pa/experiments";
import { DEFAULT_ENVIRONMENT } from "@pa/instruments";
import { t } from "@pa/i18n";

import { reportContent } from "../../report/content";
import { examFacts } from "../facts";
import { paperWords, type ExamPaper } from "../paper";

const words = paperWords("exam");
const G = DEFAULT_ENVIRONMENT.g;

export const paper: ExamPaper = {
  id: "simple-pendulum",
  title: t("experiments.simple-pendulum.title"),
  question: words.question(EXAM_MINUTES, { swings: simplePendulum.swings }),
  mark: (attempt, events) => markScript(examFacts(reportContent(attempt, events, G))),
  itemText: (id) => words.itemText(id, { swings: simplePendulum.swings }),
  lostText: words.lostText,
  followUps: words.followUps(followUps(G)),
};
