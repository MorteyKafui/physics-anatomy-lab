"use client";

import { convergingLens } from "@pa/experiments";
import { t } from "@pa/i18n";

import { LENS_ART } from "../../art/lens";
import { NotebookScreen } from "../../notebook-screen";
import { convergingLensReport } from "../report-content";

/** This practical's notebook: its snapshots drawn from its own report's figures. */
const EXPERIMENT = {
  id: convergingLens.id,
  title: t("experiments.converging-lens.title"),
  version: convergingLens.version,
  report: convergingLensReport,
};

export function ConvergingLensNotebookScreen() {
  return <NotebookScreen art={LENS_ART} experiment={EXPERIMENT} />;
}
