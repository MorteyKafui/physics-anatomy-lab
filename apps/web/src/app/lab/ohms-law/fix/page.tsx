import { t } from "@pa/i18n";
import "@pa/i18n/ohms-law";
import type { Metadata } from "next";

import { FixScreen } from "../../fix/screen";

/** Fix the experiment (FixExperiment board): practice, offline, not marked. */
export const metadata: Metadata = {
  title: `${t("lab.help.fix")} · ${t("experiments.ohms-law.title")} · Physics Anatomy`,
};

export default function FixPage() {
  return <FixScreen experiment="ohms-law" practical={t("experiments.ohms-law.title")} />;
}
