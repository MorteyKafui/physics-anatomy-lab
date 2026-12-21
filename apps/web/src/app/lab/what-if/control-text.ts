// The words for a What if control, shared by the sheet and the bar over a what-if run.
import type { WhatIfControl } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";

/** The two lens practicals share their words. */
const GROUP: Record<string, string> = {
  "ohms-law": "ohms-law",
  "converging-lens": "lens",
  "converging-lens-pins": "lens",
  "method-of-mixtures": "water",
  "method-of-mixtures-solid": "solid",
};
export const whatIfGroup = (experiment: string) => GROUP[experiment] ?? experiment;

export function controlText(experiment: string, c: WhatIfControl) {
  const g = whatIfGroup(experiment);
  return {
    label: t(`whatIf.${g}.control.${c.id}` as MessageKey),
    value: (v: number) => {
      if (c.kind === "slider") return `${v.toFixed(c.digits)} ${c.unit}`;
      const o = c.options.find((x) => x.value === v);
      return o ? t(`whatIf.${g}.option.${c.id}.${o.id}` as MessageKey) : String(v);
    },
  };
}
