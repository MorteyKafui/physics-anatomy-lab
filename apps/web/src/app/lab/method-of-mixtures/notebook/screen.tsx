"use client";

import { methodOfMixtures } from "@pa/experiments";
import { t } from "@pa/i18n";

import { MIXTURES_ART } from "../../art/mixtures";
import { NotebookScreen } from "../../notebook-screen";
import { mixturesReport } from "../report-content";

/** This practical's notebook: its snapshots drawn from its own report's figures. */
const EXPERIMENT = {
  id: methodOfMixtures.id,
  title: t("experiments.method-of-mixtures.title"),
  version: methodOfMixtures.version,
  report: mixturesReport,
};

export function MixturesNotebookScreen() {
  return <NotebookScreen art={MIXTURES_ART} experiment={EXPERIMENT} />;
}
