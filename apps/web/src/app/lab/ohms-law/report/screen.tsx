"use client";

import { ohmsLaw } from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/ohms-law-pages";

import { CIRCUIT_ART } from "../../art/ohms-law";
import { ReportScreen } from "../../report/screen";
import { ohmsLawReport } from "../report-content";

/** The Ohm's law report: the shared report screen, with this experiment's content. */
export function OhmsLawReportScreen() {
  return (
    <ReportScreen
      art={CIRCUIT_ART}
      experiment={{ id: ohmsLaw.id, title: t("experiments.ohms-law.title"), check: true }}
      build={ohmsLawReport}
    />
  );
}
