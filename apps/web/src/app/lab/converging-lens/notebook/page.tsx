import { t } from "@pa/i18n";
import "@pa/i18n/converging-lens";
import "@pa/i18n/converging-lens-pages";
import type { Metadata } from "next";

import { ConvergingLensNotebookScreen } from "./screen";

/** The snapshot notebook (step by step, every figure the student took), on the practical's own route. */
export const metadata: Metadata = {
  title: `${t("notebook.title")} · ${t("experiments.converging-lens.title")} · Physics Anatomy`,
};

export default function ConvergingLensNotebookPage() {
  return <ConvergingLensNotebookScreen />;
}
