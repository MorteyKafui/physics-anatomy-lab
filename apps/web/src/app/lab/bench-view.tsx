// The bench view's words and its step camera (StepCamera board), shared by every practical's
// bench. It loads with the bench, so the camera's words are not in the lab's first download.
import "@pa/i18n/camera";

import type { Step } from "@pa/engine";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import type { FigureCamera } from "@pa/ui/components/figure-viewport";

import { stepPlace } from "./lab-steps";

/** The zoom, pan, line-drawing and Replay controls over the bench (the shared figure viewport). */
export const VIEW_WORDS = {
  label: t("figure.view.label"),
  zoomIn: t("figure.view.zoomIn"),
  zoomOut: t("figure.view.zoomOut"),
  fit: t("figure.view.fit"),
  lineDrawing: t("figure.view.line"),
  realColour: t("figure.view.real"),
  replay: t("figure.view.replay"),
  pause: t("figure.view.pause"),
  carryOn: t("figure.view.carryOn"),
  keys: t("figure.view.keys"),
};

/** What a practical's lab tells its bench about the step camera: the step and its frame. */
export interface BenchCamera {
  readonly experimentId: string;
  readonly step: Step;
  /** The parts the step is about (the practical's step frames); none is the whole bench. */
  readonly frame: readonly string[];
}

const KEYS = [
  ["←", "lab.camera.keys.back"],
  ["→", "lab.camera.keys.next"],
  ["R", "lab.camera.keys.replay"],
  ["Space", "lab.camera.keys.pause"],
  ["0", "lab.camera.keys.fit"],
] as const;

/** The keys, as the Keys button shows them under the bench. */
const keys = (
  <div
    role="region"
    aria-label={t("figure.view.keys")}
    className="grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-1.5 border border-border bg-surface px-3.5 py-3 text-sm"
  >
    <span className="col-span-2 text-xs text-muted-foreground">{t("lab.camera.keys.title")}</span>
    {KEYS.map(([key, words]) => (
      <span key={key} className="contents">
        <kbd className="justify-self-start border border-border bg-background px-1.5 font-mono text-xs">
          {key}
        </kbd>
        <span>{t(words)}</span>
      </span>
    ))}
    <span className="col-span-2 text-xs text-muted-foreground">{t("lab.camera.keys.pan")}</span>
  </div>
);

/** The figure viewport's camera for a practical's step: its frame and what to say about it. */
export function benchCamera(c: BenchCamera | undefined): FigureCamera | undefined {
  if (!c) return undefined;
  const key = `lab.camera.frame.${c.experimentId}.${c.step}` as MessageKey;
  const frame = c.frame.length && hasMessage(key) ? t(key) : t("lab.camera.whole");
  const n = stepPlace(c.experimentId, c.step).n;
  return {
    frame: c.frame,
    step: c.step,
    caption: t("lab.camera.caption", { n, step: t(`lab.steps.${c.step}`), frame }),
    replaying: t("lab.camera.replaying", { n, frame }),
    keys,
  };
}
