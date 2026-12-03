import type { LookTokens } from "./stageshow-kit/stage";

/**
 * Our tokens on the stageshow kit's names (AGENTS.md rule 3), for every landing demo: square
 * corners, the lab's dark surfaces, the accent, and the measurement green for success.
 */
export const STAGE_LOOK: LookTokens = {
  "--ss-font": "var(--font-sans)",
  "--ss-mono": "var(--font-mono)",
  "--ss-radius-sm": "0px",
  "--ss-radius-md": "0px",
  "--ss-radius-lg": "0px",
  "--ss-radius-window": "0px",
  "--ss-radius-pill": "0px",
  "--ss-surface": "var(--pa-ink-850)",
  "--ss-chrome": "var(--pa-ink-900)",
  "--ss-raised": "var(--pa-ink-800)",
  "--ss-canvas": "var(--pa-ink-900)",
  "--ss-line": "var(--pa-line)",
  "--ss-line-faint": "var(--pa-line)",
  "--ss-text": "var(--pa-text-muted)",
  "--ss-text-strong": "var(--pa-text)",
  "--ss-text-faint": "var(--pa-text-faint)",
  "--ss-accent": "var(--pa-accent)",
  "--ss-accent-soft": "color-mix(in srgb, var(--pa-accent) 16%, transparent)",
  "--ss-accent-text": "var(--pa-ink-950)",
  "--ss-danger": "var(--pa-accent)",
  "--ss-danger-soft": "var(--pa-dash-chip-red-bg)",
  "--ss-success": "var(--pa-topic-measurement)",
  "--ss-success-soft": "var(--pa-dash-chip-green-bg)",
};
