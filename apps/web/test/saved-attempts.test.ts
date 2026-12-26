import { createMemoryStore, importAttempt, type Attempt, type LabEvent } from "@pa/engine";
import {
  benchPeriod,
  lensWorld,
  methodOfMixtures,
  ohmsLawWorld,
  solidWorld,
} from "@pa/experiments";
import { currentVersion, opensToday, RELEASES, upgradeEvents } from "@pa/experiments/versions";
import { describe, expect, test } from "bun:test";

import { convergingLensReport } from "../src/app/lab/converging-lens/report-content";
import { lensPinsReport } from "../src/app/lab/converging-lens-pins/report-content";
import { solidReport } from "../src/app/lab/method-of-mixtures-solid/report-content";
import { mixturesReport } from "../src/app/lab/method-of-mixtures/report-content";
import { ohmsLawReport } from "../src/app/lab/ohms-law/report-content";
import { reportContent, type ReportContent } from "../src/app/lab/report/content";

/**
 * A finished attempt from every version of every experiment ever released still opens, and still
 * gives the results it gave then (ADR 0075). If one of these fails, the change alters students'
 * saved work: it needs a new major version, with the old one kept. Never save the file again to make
 * it pass. How to add one: packages/experiments/README.md.
 */

const REPORTS: Record<
  keyof typeof RELEASES,
  (attempt: Attempt, events: readonly LabEvent[]) => ReportContent
> = {
  "simple-pendulum": reportContent,
  "ohms-law": ohmsLawReport,
  "converging-lens": convergingLensReport,
  "converging-lens-pins": lensPinsReport,
  "method-of-mixtures": mixturesReport,
  "method-of-mixtures-solid": solidReport,
};

/** What the same seed builds, so an attempt carried on goes on with the same apparatus. */
const APPARATUS: Record<keyof typeof RELEASES, (seed: number) => unknown> = {
  "simple-pendulum": () => ({ period: benchPeriod(9.81) }),
  "ohms-law": ohmsLawWorld,
  "converging-lens": lensWorld,
  "converging-lens-pins": lensWorld,
  "method-of-mixtures": () => ({ ...methodOfMixtures, version: undefined }),
  "method-of-mixtures-solid": solidWorld,
};
/** To 9 figures: the last ones may differ between computers. */
const rounded = (x: unknown): unknown =>
  JSON.parse(
    JSON.stringify(x, (_, v: unknown) => (typeof v === "number" ? Number(v.toPrecision(9)) : v)),
  );

const NUMBER = /[−-]?\d+(?:\.\d+)?/g;
const to3 = (x: number | undefined) => x && Number(x.toPrecision(3));

/** The numbers in a report, and the mistakes found. Its wording may improve in any version. */
const resultsOf = ({ facts, ...report }: ReportContent) => ({
  rows: report.table.rows,
  bench: report.bench.values,
  graph: report.graph.values,
  calculation: report.sections.find((s) => s.id === "calculation")?.generated.match(NUMBER),
  // As the student read it off their line, then as the fitted line gives it with its uncertainty.
  results: facts.results.map((r) => [r.text, r.quoted]),
  accepted: facts.accepted && [
    facts.accepted.text,
    to3(facts.accepted.off),
    to3(facts.accepted.allowed),
  ],
  rightGraph: facts.rightGraph,
  mistakes: facts.mistakes.map((m) => `${m.rule}${m.stillIn ? ", still in" : ""}`),
});

for (const [id, versions] of Object.entries(RELEASES))
  describe(id, () => {
    for (const version of versions)
      test(`an attempt made with ${version} opens and gives the same results`, async () => {
        const file: unknown = await Bun.file(
          new URL(`./saved-attempts/${id}@${version}.json`, import.meta.url),
        ).json();
        const store = createMemoryStore({ device: "test" });
        const { attempt } = await importAttempt(store, file);
        expect(attempt).toMatchObject({ experimentId: id, experimentVersion: version });
        expect(opensToday(version, currentVersion(id))).toBe(true);

        const events = upgradeEvents(attempt, await store.events(attempt.id));
        const report = REPORTS[id as keyof typeof RELEASES](attempt, events);
        expect(report.facts.results.length).toBeGreaterThan(0);
        expect(report.bench.footer).toContain(`version ${version}`);
        expect(resultsOf(report)).toMatchSnapshot("results");
        expect(rounded(APPARATUS[id as keyof typeof RELEASES](attempt.seed))).toMatchSnapshot(
          "apparatus",
        );
      });
  });
