import type { ExamPaper } from "../paper";

/**
 * Every experiment's exam paper, loaded when its exam is opened. An experiment without one fails
 * apps/web/test/exam-papers.test.ts, which goes through the catalogue (ADR 0060).
 */
export const PAPERS: Readonly<Record<string, () => Promise<{ paper: ExamPaper }>>> = {
  "simple-pendulum": () => import("./simple-pendulum"),
  "ohms-law": () => import("./ohms-law"),
  "converging-lens": () => import("./converging-lens"),
  "converging-lens-pins": () => import("./converging-lens-pins"),
  "method-of-mixtures": () => import("./method-of-mixtures"),
  "method-of-mixtures-solid": () => import("./method-of-mixtures-solid"),
};
