import { t } from "@pa/i18n";
import "@pa/i18n/method-of-mixtures";
import "@pa/i18n/method-of-mixtures-pages";
import type { Metadata } from "next";

import { MixturesNotebookScreen } from "./screen";

/** The snapshot notebook (step by step, every figure the student took), on the practical's own route. */
export const metadata: Metadata = {
  title: `${t("notebook.title")} · ${t("experiments.method-of-mixtures.title")} · Physics Anatomy`,
};

export default function MixturesNotebookPage() {
  return <MixturesNotebookScreen />;
}
