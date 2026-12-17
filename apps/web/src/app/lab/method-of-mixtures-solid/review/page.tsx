import { t } from "@pa/i18n";
import "@pa/i18n/method-of-mixtures-pages";
import type { Metadata } from "next";

import { ReviewPageScreen } from "./screen";

/** Review (FixExperiment board): this practical's runs, their results and their mistakes. */
export const metadata: Metadata = {
  title: `${t("review.title")} · ${t("experiments.method-of-mixtures-solid.title")} · Physics Anatomy`,
};

export default function ReviewPage() {
  return <ReviewPageScreen practical={t("experiments.method-of-mixtures-solid.title")} />;
}
