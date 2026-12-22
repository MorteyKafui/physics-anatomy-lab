// The bench view's words and its step camera (StepCamera board), shared by every practical's
// bench. It loads with the bench, so the camera's words are not in the lab's first download.
import "@pa/i18n/camera";

import { STEPS, type Step } from "@pa/engine";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import { FigureViewport, type FigureViewportProps } from "@pa/ui/components/figure-viewport";
import { StepCameraViewport, type FigureCamera } from "@pa/ui/components/step-camera";
import { lazy, Suspense, useContext } from "react";

import { BenchOverlay } from "./bench-overlay";

/** The zoom, pan, line-drawing and Replay controls over the bench (the shared figure viewport). */
export const VIEW_WORDS = {
  label: t("figure.view.label"),
  zoomIn: t("figure.view.zoomIn"),
  zoomOut: t("figure.view.zoomOut"),
  fit: t("figure.view.fit"),
  lineDrawing: t("figure.view.line"),
  realColour: t("figure.view.real"),
};

const CAMERA_WORDS = {
  replay: t("figure.view.replay"),
  pause: t("figure.view.pause"),
  carryOn: t("figure.view.carryOn"),
  keys: t("figure.view.keys"),
  replayDoes: t("figure.view.replayDoes"),
  keysDoes: t("figure.view.keysDoes"),
};

/** The camera's caption above the bench (about 28 px): a bench sized to fit the screen leaves room for it. */
export const captionRoom = (camera: BenchCamera | undefined) => (camera ? 28 : 0);

/** What a practical's lab tells its bench about the step camera: the step and its frame. */
export interface BenchCamera {
  readonly experimentId: string;
  readonly step: Step;
  /** The parts the step is about (the practical's step frames); none is the whole bench. */
  readonly frame: readonly string[];
}

/** The keys, as the Keys button shows them under the bench: loaded when it is first pressed. */
const BenchKeys = lazy(() => import("./bench-keys"));
const keys = (
  <Suspense fallback={null}>
    <BenchKeys />
  </Suspense>
);

/** The figure viewport's camera for a practical's step: its frame and what to say about it. */
function benchCamera(c: BenchCamera): FigureCamera {
  const key = `lab.camera.frame.${c.experimentId}.${c.step}` as MessageKey;
  const frame = c.frame.length && hasMessage(key) ? t(key) : t("lab.camera.whole");
  // Every practical's lab shows all ten steps (lab-steps.ts), so a step's number is its place.
  const n = STEPS.indexOf(c.step) + 1;
  return {
    frame: c.frame,
    step: c.step,
    caption: t("lab.camera.caption", { n, step: t(`lab.steps.${c.step}`), frame }),
    replaying: t("lab.camera.replaying", { n, frame }),
    keys,
    words: CAMERA_WORDS,
  };
}

/** A practical's bench view: with the step camera where its lab gives one. */
export function BenchView({
  camera,
  ...props
}: Omit<FigureViewportProps, "words"> & { camera?: BenchCamera | undefined }) {
  // The right and wrong labels' pins, laid over the bench by the lab frame (GoodBadLabels board).
  const overlay = useContext(BenchOverlay);
  return camera ? (
    <StepCameraViewport
      {...props}
      overlay={overlay}
      words={VIEW_WORDS}
      camera={benchCamera(camera)}
    />
  ) : (
    <FigureViewport {...props} overlay={overlay} words={VIEW_WORDS} />
  );
}
