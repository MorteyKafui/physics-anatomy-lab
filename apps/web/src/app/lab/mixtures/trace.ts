/** The most points the trace is drawn with: one for each unit across it (calorimeter.tsx). */
export const TRACE_POINTS = 256;

/**
 * The seconds since the pour at which the thermometer's trace has a point: every second at first,
 * then further apart, and always the latest. The mixture's clock runs on while the page is closed,
 * so a pour from yesterday is a day of seconds: one point for each was 86,400, worked out and drawn
 * again every second.
 */
export function traceSeconds(latest: number): number[] {
  const apart = Math.max(1, Math.ceil(latest / TRACE_POINTS));
  const at = Array.from({ length: Math.floor(latest / apart) + 1 }, (_, i) => i * apart);
  if (at.at(-1) !== latest) at.push(latest);
  return at;
}
