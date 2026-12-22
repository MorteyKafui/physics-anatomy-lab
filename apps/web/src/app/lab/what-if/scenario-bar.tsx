"use client";
// The bar over a what-if run in every practical other than the pendulum: what it changed, that it
// is not marked, and the way back. Loaded only in a what-if run.
import type { LabEvent } from "@pa/engine";
import { whatIfModelFor } from "@pa/experiments";
import { scenarioOf } from "@pa/experiments/what-if-scenario";
import { t } from "@pa/i18n";
import "@pa/i18n/what-if";
import { Button } from "@pa/ui/components/button";

import { backToPractice } from "../use-attempt";
import { controlText } from "./control-text";

export function ScenarioBar({
  experiment,
  events,
}: {
  experiment: string;
  events: readonly LabEvent[];
}) {
  const model = whatIfModelFor(experiment);
  const set =
    model &&
    scenarioOf(
      events,
      experiment,
      model.controls.map((c) => c.id),
    );
  if (!model || !set) return null;
  return (
    <div
      role="status"
      className="relative z-10 flex flex-wrap items-center gap-3 border-b border-border bg-surface px-5 py-3 text-sm"
    >
      <span>
        {t("lab.whatIf.bar", {
          scenario: model.controls
            .map(
              (c) =>
                `${controlText(experiment, c).label}: ${controlText(experiment, c).value(set[c.id]!)}`,
            )
            .join(" · "),
        })}
      </span>
      <Button
        variant="outline"
        size="sm"
        onClick={() => void backToPractice(experiment).then(() => window.location.reload())}
      >
        {t("lab.whatIf.back")}
      </Button>
    </div>
  );
}
