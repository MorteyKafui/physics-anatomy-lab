/**
 * English (en-GB) messages for the step camera (design/mockups/StepCamera.dc.html). Registered by
 * importing "@pa/i18n/camera" in the lab's bench view, which loads with the bench, so the lab's
 * first download does not carry them.
 */
export const enGBCamera = {
  "figure.view.replay": "Replay this step",
  "figure.view.pause": "Pause",
  "figure.view.carryOn": "Carry on",
  "figure.view.keys": "Keys",
  "lab.camera.caption": "Step {n}, {step}: {frame}",
  "lab.camera.replaying": "Replaying step {n}: from the whole bench to {frame}",
  "lab.camera.whole": "the whole bench",
  "lab.camera.frame.simple-pendulum.measure": "the rule at the clamp and the bob’s mark",
  "lab.camera.frame.ohms-law.measure": "the meters and the jockey",
  "lab.camera.frame.converging-lens.measure": "the lens and the screen",
  "lab.camera.frame.converging-lens-pins.measure": "the lens and the search pin",
  "lab.camera.frame.method-of-mixtures.measure": "the thermometer in the calorimeter",
  "lab.camera.frame.method-of-mixtures-solid.measure": "the thermometer in the calorimeter",
  "lab.camera.keys.title": "Keys, anywhere in the lab but a box you are typing in",
  "lab.camera.keys.back": "The step before",
  "lab.camera.keys.next": "The next step, once this one is done",
  "lab.camera.keys.replay": "Replay this step: the view moves again from the whole bench",
  "lab.camera.keys.pause": "Pause the replay, or carry on",
  "lab.camera.keys.fit": "Show it all (with the bench view focused)",
  "lab.camera.keys.pan": "With the bench view focused and zoomed in, the arrows pan it.",
} as const;
