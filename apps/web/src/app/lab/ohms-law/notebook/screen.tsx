"use client";

import { ohmsLaw } from "@pa/experiments";
import { t } from "@pa/i18n";

import { CIRCUIT_ART } from "../../art/ohms-law";
import { NotebookScreen } from "../../notebook-screen";
import { ohmsLawReport } from "../report-content";

/** This practical's notebook: its snapshots drawn from its own report's figures. */
const EXPERIMENT = {
  id: ohmsLaw.id,
  title: t("experiments.ohms-law.title"),
  version: ohmsLaw.version,
  report: ohmsLawReport,
};

export function OhmsLawNotebookScreen() {
  return <NotebookScreen art={CIRCUIT_ART} experiment={EXPERIMENT} />;
}
