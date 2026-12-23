"use client";

import { hotSolid } from "@pa/experiments";
import { t } from "@pa/i18n";

import { MIXTURES_ART } from "../../art/mixtures";
import { NotebookScreen } from "../../notebook-screen";
import { solidReport } from "../report-content";

/** This practical's notebook: its snapshots drawn from its own report's figures. */
const EXPERIMENT = {
  id: hotSolid.id,
  title: t("experiments.method-of-mixtures-solid.title"),
  version: hotSolid.version,
  report: solidReport,
};

export function SolidNotebookScreen() {
  return <NotebookScreen art={MIXTURES_ART} experiment={EXPERIMENT} />;
}
