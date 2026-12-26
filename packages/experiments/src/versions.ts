import type { LabEvent } from "@pa/engine";

/**
 * The versions of each experiment (ADR 0075). Every attempt records the one it was made with, so a
 * change to an experiment never quietly changes saved work.
 *
 * - **Patch and minor** (wording, a hint, a new option, a fix that changes no result): the new
 *   version opens the attempt, through UPGRADES if its events need changing.
 * - **Major** (the model, the apparatus a seed builds, the steps or the marks change): the old
 *   version has to stay loadable, and the attempt opens in it, read only.
 *
 * Kept apart from the experiments, so a lab that needs only a version loads nothing else.
 */

/** Every version released, oldest first; the last is today's. Never remove one. */
export const RELEASES = {
  "simple-pendulum": ["1.0.0"],
  "ohms-law": ["1.0.0"],
  "converging-lens": ["1.0.0"],
  "converging-lens-pins": ["1.0.0"],
  "method-of-mixtures": ["1.0.0"],
  "method-of-mixtures-solid": ["1.0.0"],
} as const satisfies Record<string, readonly [string, ...string[]]>;

/** Today's version of an experiment. */
export function currentVersion(experimentId: string): string {
  const latest = (RELEASES as Record<string, readonly string[]>)[experimentId]?.at(-1);
  if (!latest) throw new RangeError(`no experiment ${experimentId}`);
  return latest;
}

/** How a minor or patch version changes an event saved by an earlier one. */
export interface Upgrade {
  experimentId: string;
  /** The version that needs it. */
  to: string;
  /**
   * The event as this version records it. An attempt carried on in a new version holds events from
   * both, so an event that is already right must come back unchanged.
   */
  event: (event: LabEvent) => LabEvent;
}

/** Oldest first. None yet: every experiment is at its first version. */
export const UPGRADES: readonly Upgrade[] = [];

const parts = (version: string) => version.split(".").map(Number);

function compareVersions(a: string, b: string): number {
  const [x, y] = [parts(a), parts(b)];
  return x[0]! - y[0]! || x[1]! - y[1]! || x[2]! - y[2]!;
}

/** Whether today's version of the experiment opens an attempt made with `madeWith`. */
export const opensToday = (madeWith: string, today: string) =>
  parts(madeWith)[0] === parts(today)[0];

/** An attempt's events as today's version records them. The saved ones are never changed. */
export function upgradeEvents(
  attempt: { experimentId: string; experimentVersion: string },
  events: readonly LabEvent[],
  upgrades: readonly Upgrade[] = UPGRADES,
): LabEvent[] {
  const due = upgrades.filter(
    (u) =>
      u.experimentId === attempt.experimentId &&
      opensToday(attempt.experimentVersion, u.to) &&
      compareVersions(u.to, attempt.experimentVersion) > 0,
  );
  return events.map((e) => due.reduce((event, u) => u.event(event), e));
}
