import type { Step } from "@pa/engine";
import {
  percent,
  printed,
  revisionRows,
  type RevisionEffect,
  type RevisionPractical,
} from "@pa/experiments/revision-sheet";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/revision";

import { stepPlace } from "../lab-steps";

/**
 * The revision sheet's words and numbers (design/mockups/RevisionSheet.dc.html), for the page on
 * screen and the PDF alike. The practical declares its part in packages/experiments
 * (revision-<id>.ts); every number comes from there, worked out by the physics, and the words are
 * the lab's own.
 */

export interface RevisionEffectLine {
  /** ↑ high, ↓ low, or no change. */
  dir: "up" | "down" | "same";
  text: string;
}

export interface RevisionRowContent {
  effects: RevisionEffectLine[];
  detail: string;
  cause: string;
  fix: string;
  step: Step;
  /** The step's place in the lab, and its name. */
  n: number;
  stepName: string;
  /** Where "See it" goes: the lab, at that step. */
  href: string;
  changes: boolean;
}

export interface RevisionContent {
  experiment: string;
  subtitle: string;
  formula: string;
  formula2: string;
  symbols: { k: string; v: string }[];
  plot: { k: string; v: string }[];
  bench: string;
  numbers: { value: string; label: string; note: string }[];
  rows: RevisionRowContent[];
  precautions: string[];
  sources: string[];
  foot: string;
}

const msg = (key: string, params?: Record<string, string | number>) => t(key as MessageKey, params);
/** The numbered keys that exist: prefix.1, prefix.2, … */
const numbered = (prefix: string) => {
  const out: number[] = [];
  for (let i = 1; hasMessage(`${prefix}.${i}.k`); i++) out.push(i);
  return out;
};
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function effectLine(name: string, e: RevisionEffect): RevisionEffectLine {
  if (e.none) return { dir: "same", text: t("revision.see.same", { name }) };
  const amount =
    e.as === "percent"
      ? `${percent(e.fraction)}%`
      : `${printed(Math.abs(e.change), e.digits)} ${e.unit}`;
  const up = e.change > 0;
  return {
    dir: up ? "up" : "down",
    text: t(up ? "revision.see.high" : "revision.see.low", { name, amount }),
  };
}

const withUnit = (v: number, e: RevisionEffect) => `${printed(v, e.digits)} ${e.unit}`;

export function revisionContent(p: RevisionPractical<unknown>): RevisionContent {
  const R = `revision.${p.experiment}`;
  const name = (id: string) => msg(`${R}.result.${id}`);
  /** The name before a value, only where the table reports more than one result. */
  const lead = (id: string) => (p.results.length > 1 ? `${name(id)} ` : "");
  return {
    experiment: p.experiment,
    subtitle: msg(`${R}.subtitle`, p.params),
    formula: msg(`${R}.formula`, p.params),
    formula2: msg(`${R}.formula2`, p.params),
    symbols: numbered(`${R}.symbol`).map((i) => ({
      k: msg(`${R}.symbol.${i}.k`, p.params),
      v: msg(`${R}.symbol.${i}.v`, p.params),
    })),
    plot: numbered(`${R}.plot`).map((i) => ({
      k: msg(`${R}.plot.${i}.k`, p.params),
      v: msg(`${R}.plot.${i}.v`, p.params),
    })),
    bench: msg(`${R}.bench`, p.params),
    numbers: p.numbers.map((n) => ({
      value: n.value,
      label: msg(`${R}.number.${n.id}.label`, n.params),
      note: msg(`${R}.number.${n.id}.note`, n.params),
    })),
    rows: revisionRows(p).map((r) => {
      const place = stepPlace(p.experiment, r.step);
      const moved = r.effects.filter((e) => !e.none);
      return {
        // What moved first; a result that did not move is said only when another did.
        effects: r.changes
          ? [...moved, ...r.effects.filter((e) => e.none)].map((e) => effectLine(name(e.id), e))
          : r.effects.map((e) => effectLine(name(e.id), e)),
        detail: r.effects
          .map((e) =>
            e.none
              ? t("revision.detail.same", { value: lead(e.id) + withUnit(e.value, e) })
              : t("revision.detail.moved", {
                  value: lead(e.id) + withUnit(e.value, e),
                  right: printed(e.right, e.digits),
                }),
          )
          .join(" · "),
        // Fix the experiment's words, unless the sheet names its quantities differently.
        cause: hasMessage(`${R}.cause.${r.cause}`)
          ? msg(`${R}.cause.${r.cause}`)
          : msg(`fix.cause.${p.copy}.${r.cause}`),
        fix: sentence(msg(`fix.rule.${p.copy}.${r.cause}`)),
        step: r.step,
        n: place.n,
        stepName: t(`lab.steps.${r.step}`),
        href: `/lab/${p.experiment}?step=${r.step}`,
        changes: r.changes,
      };
    }),
    precautions: p.precautions.map((l) => msg(l.key, l.params)),
    sources: p.sources.map((l) => msg(l.key, l.params)),
    foot: msg(`${R}.foot`, p.params),
  };
}
