import { t } from "@pa/i18n";
import "@pa/i18n/ohms-law";
import "@pa/i18n/ohms-law-pages";
import type { Metadata } from "next";

import { OhmsLawNotebookScreen } from "./screen";

/** The snapshot notebook (step by step, every figure the student took), on the practical's own route. */
export const metadata: Metadata = {
  title: `${t("notebook.title")} · ${t("experiments.ohms-law.title")} · Physics Anatomy`,
};

export default function OhmsLawNotebookPage() {
  return <OhmsLawNotebookScreen />;
}
