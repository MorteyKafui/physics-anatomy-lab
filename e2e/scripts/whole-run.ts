/**
 * CI runs the browser tests on several machines (ADR 0067). This holds the parts to the whole:
 * every test there is ran once and passed, or was skipped by the test itself. It also lists the
 * slowest, so a run that is getting longer shows why.
 *
 *   bun scripts/whole-run.ts <expected.json> <ran.json>
 *
 * Both are Playwright's JSON report: the first from `playwright test --list`, the second from
 * `playwright merge-reports`. The summary is Markdown, on standard output.
 */
import { readFileSync } from "node:fs";

interface Suite {
  readonly title: string;
  readonly suites?: readonly Suite[];
  readonly specs?: readonly {
    readonly title: string;
    readonly file: string;
    readonly line: number;
    readonly tests: readonly {
      readonly projectName: string;
      /** "expected", "unexpected", "flaky" or "skipped". */
      readonly status?: string;
      readonly results?: readonly { readonly duration: number }[];
    }[];
  }[];
}
export interface Report {
  readonly suites: readonly Suite[];
  readonly errors?: readonly { readonly message?: string }[];
}

interface Ran {
  readonly status: string;
  readonly ms: number;
}

/** Each test by its project, file, groups and title, with every time it is in the report. */
export function testsIn(report: Report): Map<string, Ran[]> {
  const all = new Map<string, Ran[]>();
  const walk = (suite: Suite, groups: readonly string[]) => {
    for (const spec of suite.specs ?? [])
      for (const t of spec.tests) {
        const file = spec.file.replaceAll("\\", "/");
        const name = `[${t.projectName}] ${[file, ...groups, spec.title].join(" › ")}`;
        const ms = (t.results ?? []).reduce((sum, r) => sum + r.duration, 0);
        all.set(name, [...(all.get(name) ?? []), { status: t.status ?? "none", ms }]);
      }
    for (const inner of suite.suites ?? []) walk(inner, [...groups, inner.title]);
  };
  // The outermost suites are the files, which the name already has.
  for (const file of report.suites) walk(file, []);
  return all;
}

/** What is wrong with the run, one line each; empty when the whole suite ran and passed. */
export function problems(expected: Report, ran: Report): string[] {
  const want = testsIn(expected);
  const got = testsIn(ran);
  if (want.size === 0) return ["The list of tests is empty."];
  const found = (ran.errors ?? []).map((e) => `Error outside a test: ${e.message ?? "unknown"}`);
  for (const [name, listed] of want) {
    const runs = got.get(name) ?? [];
    if (runs.length < listed.length) found.push(`Did not run: ${name}`);
    if (runs.length > listed.length) found.push(`Ran more than once: ${name}`);
  }
  for (const [name, runs] of got) {
    if (!want.has(name)) found.push(`Not in the list: ${name}`);
    for (const { status } of runs)
      if (status !== "expected" && status !== "skipped") found.push(`${status}: ${name}`);
  }
  return found;
}

const time = (ms: number) =>
  ms < 60_000
    ? `${(ms / 1000).toFixed(1)} s`
    : `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`;

export function summary(expected: Report, ran: Report): string {
  const wrong = problems(expected, ran);
  const all = [...testsIn(ran)].flatMap(([name, runs]) => runs.map((r) => ({ name, ...r })));
  const count = (status: string) => all.filter((t) => t.status === status).length;
  const total = all.reduce((sum, t) => sum + t.ms, 0);
  const slowest = [...all].sort((a, b) => b.ms - a.ms).slice(0, 15);
  return [
    `### Browser tests: ${wrong.length === 0 ? "all ran and passed" : `${wrong.length} problems`}`,
    "",
    `${count("expected")} passed and ${count("skipped")} skipped themselves, of ` +
      `${[...testsIn(expected).values()].flat().length} tests. ${time(total)} of testing in all.`,
    "",
    ...wrong.slice(0, 50).map((w) => `- ${w}`),
    ...(wrong.length > 50 ? [`- and ${wrong.length - 50} more`] : []),
    "",
    "| Slowest tests | Time |",
    "| --- | --- |",
    ...slowest.map((t) => `| ${t.name.replaceAll("|", "\\|")} | ${time(t.ms)} |`),
    "",
  ].join("\n");
}

if (import.meta.main) {
  const [expected, ran] = process.argv
    .slice(2)
    .map((f) => JSON.parse(readFileSync(f, "utf8")) as Report);
  if (!expected || !ran) throw new Error("usage: whole-run.ts <expected.json> <ran.json>");
  process.stdout.write(summary(expected, ran));
  if (problems(expected, ran).length > 0) process.exit(1);
}
