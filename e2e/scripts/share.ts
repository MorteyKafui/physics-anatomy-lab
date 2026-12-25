/**
 * Shares the browser tests between CI's machines by how long they take, not by how many there are
 * (ADR 0067). Playwright's own --shard gives each machine the same number of tests, so one machine
 * got the slow ones and everybody waited for it.
 *
 *   bun scripts/share.ts <listed.json> <part> <parts>   the tests for one machine, on standard output
 *   bun scripts/share.ts --learn <ran.json>             writes timings.json from a finished run
 *
 * The first reads `playwright test --list --reporter=json` and prints a file for --test-list. The
 * second reads ran.json, from the "whole-run" artifact of a run on main.
 *
 * The timings only decide who runs what. When they are old the parts are less even, and nothing is
 * lost: every machine works out the same shares from the same commit, and whole-run.ts still fails
 * a run in which any test is missing or ran twice.
 */
import { readFileSync, writeFileSync } from "node:fs";

import { testsIn, type Report } from "./whole-run";

/** Seconds: the usual test of each file on each project, and each test that is slow by itself. */
export interface Timings {
  readonly files: Readonly<Record<string, number>>;
  readonly slow: Readonly<Record<string, number>>;
}

/** A test this long is worth placing by itself, not as one of its file. */
const SLOW_S = 8;

// "[phone] lab.spec.ts › group › title" is in "[phone] lab.spec.ts".
const fileOf = (name: string) => name.split(" › ", 1)[0]!;
const round = (s: number) => Math.round(s * 10) / 10;
const byName = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const sorted = (all: Map<string, number>) =>
  Object.fromEntries([...all].sort(([a], [b]) => byName(a, b)).map(([k, s]) => [k, round(s)]));

export function learn(ran: Report): Timings {
  const slow = new Map<string, number>();
  const rest = new Map<string, number[]>();
  for (const [name, runs] of testsIn(ran)) {
    if (name.startsWith("[performance]")) continue;
    const s = Math.max(...runs.map((r) => r.ms)) / 1000;
    if (s >= SLOW_S) slow.set(name, s);
    else rest.set(fileOf(name), [...(rest.get(fileOf(name)) ?? []), s]);
  }
  const mean = (all: number[]) => all.reduce((sum, s) => sum + s, 0) / all.length;
  const files = new Map([...rest].map(([file, all]) => [file, mean(all)]));
  return { files: sorted(files), slow: sorted(slow) };
}

/** The tests of each part: the longest first, each to the part with the least to do so far. */
export function shares(names: readonly string[], timings: Timings, parts: number): string[][] {
  const known = Object.values(timings.files).sort((a, b) => a - b);
  const usual = known[Math.floor(known.length / 2)] ?? 1;
  const tests = names
    .map((name) => ({ name, s: timings.slow[name] ?? timings.files[fileOf(name)] ?? usual }))
    .sort((a, b) => b.s - a.s || byName(a.name, b.name));
  const out = Array.from({ length: parts }, () => ({ s: 0, names: [] as string[] }));
  for (const t of tests) {
    const least = out.reduce((a, b) => (b.s < a.s ? b : a));
    least.names.push(t.name);
    least.s += t.s;
  }
  return out.map((p) => p.names.sort(byName));
}

/** As --test-list reads it: "[phone] › lab.spec.ts › group › title". */
export const line = (name: string) => name.replace("] ", "] › ");

if (import.meta.main) {
  const TIMINGS = new URL("../timings.json", import.meta.url);
  const read = (file: string | URL) => JSON.parse(readFileSync(file, "utf8")) as unknown;
  const [first, second, third] = process.argv.slice(2);
  if (first === "--learn" && second) {
    writeFileSync(TIMINGS, `${JSON.stringify(learn(read(second) as Report), null, 2)}\n`);
  } else {
    const [part, parts] = [Number(second), Number(third)];
    if (!first || !(parts >= 1) || !(part >= 1 && part <= parts))
      throw new Error("usage: share.ts <listed.json> <part> <parts> | --learn <ran.json>");
    const names = [...testsIn(read(first) as Report).keys()];
    const mine = shares(names, read(TIMINGS) as Timings, parts)[part - 1]!;
    if (mine.length === 0) throw new Error("No tests for this part.");
    process.stdout.write(`${mine.map(line).join("\n")}\n`);
  }
}
