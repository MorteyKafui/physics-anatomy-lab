/**
 * Tries (LabCoach board): each time the coach raises a mistake counts as a try at that step. From
 * the second try at a mistake the coach can fix it, so a student is never left stuck.
 */
export const FIX_AFTER = 2;

/** The tries after the coach has raised these mistakes (rule ids) once more. */
export function countTries(
  tries: Readonly<Record<string, number>>,
  raised: readonly string[],
): Record<string, number> {
  const next = { ...tries };
  for (const rule of new Set(raised)) next[rule] = (next[rule] ?? 0) + 1;
  return next;
}

/** Whether "Fix it for me" is offered for a mistake: on the bench, from the second try. */
export const offersFix = (
  tries: Readonly<Record<string, number>>,
  rule: string,
  onBench: boolean,
) => onBench && (tries[rule] ?? 0) >= FIX_AFTER;
