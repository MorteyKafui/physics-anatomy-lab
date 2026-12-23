"use client";

import { lensPins } from "@pa/experiments";
import { t } from "@pa/i18n";

import { LENS_ART } from "../../art/lens";
import { NotebookScreen } from "../../notebook-screen";
import { lensPinsReport } from "../report-content";

/** This practical's notebook: its snapshots drawn from its own report's figures. */
const EXPERIMENT = {
  id: lensPins.id,
  title: t("experiments.converging-lens-pins.title"),
  version: lensPins.version,
  report: lensPinsReport,
};

export function LensPinsNotebookScreen() {
  return <NotebookScreen art={LENS_ART} experiment={EXPERIMENT} />;
}
