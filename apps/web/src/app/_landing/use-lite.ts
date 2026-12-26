import { liteOn } from "../lite";

/**
 * Whether the page should stay still (landing page brief, decision 2): Lite mode or reduced motion.
 * Call it in an effect, never while rendering, so the server's HTML and the first paint match.
 */
export function stillPage(): boolean {
  if (typeof window === "undefined") return true;
  return (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false) || liteOn();
}
