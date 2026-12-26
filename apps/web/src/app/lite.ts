/**
 * Lite mode (docs/planning/master-plan-gap-fixes.md, ADR 0076): on a weak phone or a small data plan
 * the site leaves out what costs work and teaches nothing: soft shadows, wood grain, the
 * homepage's moving demos, and pages fetched before they are asked for. The physics, the bench's own
 * motion and every control stay. It comes on by itself, and the student's own choice in the settings always wins.
 */

const KEY = "pa:lite";
type Choice = "on" | "off";

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

let slow = false;
/** The choice when the browser will not keep it (a private window): it lasts as long as the page. */
let unsaved: Choice | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

function choice(): Choice | undefined {
  try {
    const kept = window.localStorage.getItem(KEY);
    if (kept === "on" || kept === "off") return kept;
  } catch {
    // Storage blocked: the choice below.
  }
  return unsaved;
}

/** What the browser says of the device: 2 GB of memory or less, or a visitor saving data. */
function weak(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: NetworkInformation };
  return (
    (window.matchMedia?.("(prefers-reduced-data: reduce)").matches ?? false) ||
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) ||
    nav.connection?.saveData === true ||
    /(^|-)2g$/.test(nav.connection?.effectiveType ?? "")
  );
}

/** Whether Lite mode is on. Only in the browser: never while rendering on the server. */
export function liteOn(): boolean {
  const chosen = choice();
  return chosen ? chosen === "on" : slow || weak();
}

export function chooseLite(on: boolean) {
  unsaved = on ? "on" : "off";
  try {
    window.localStorage.setItem(KEY, unsaved);
  } catch {
    // Storage blocked: it holds until the page is left.
  }
  tell();
}

/** The screen has been seen to be slow: Lite mode for the rest of this visit, unless chosen off. */
export function foundSlow() {
  slow = true;
  tell();
}

export function watchLite(listener: () => void) {
  listeners.add(listener);
  // Chosen in another tab.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/**
 * Whether a screen that drew its frames these times apart, ms, is under 30 frames a second. The
 * middle one decides, so the pauses while a page loads do not count. A little over 1/30 s is let
 * through: some phones saving their battery draw at exactly 30.
 */
export function isSlow(gaps: readonly number[]): boolean {
  if (gaps.length < 30) return false;
  const middle = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)]!;
  return middle > 1000 / 30 + 1;
}
