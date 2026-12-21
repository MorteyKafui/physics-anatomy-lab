/**
 * English (en-GB) messages for the lesson details (design/mockups/LessonDetails.dc.html): each
 * practical's goals, its difficulty and time, and the words round them. Registered by importing
 * "@pa/i18n/lesson", in the lab's lesson panel (loaded after the bench) and on the experiment
 * pages, so the lab's first download does not carry them.
 */
export const enGBLesson = {
  "lesson.title": "You’ll learn",
  "lesson.count": "{n} of {total}",
  "lesson.button": "You’ll learn: {n} of {total} done",
  "lesson.how":
    "Each goal ticks itself when you finish its step with no mistake left open. Kept on this device only.",
  "lesson.difficulty.label": "Difficulty",
  "lesson.difficulty.introductory": "Introductory",
  "lesson.difficulty.intermediate": "Intermediate",
  "lesson.difficulty.advanced": "Advanced",
  "lesson.minutes.short": "About {minutes} min",
  "lesson.minutes.long": "About {minutes} minutes",
  "lesson.steps": "{n} steps",
  "lesson.state.todo": "to do",
  "lesson.state.done": "done",
  "lesson.state.putRight": "done, put right",
  "lesson.state.notYet": "not yet",
  "lesson.note.putRight":
    "Put right: the coach raised a mistake in {step}, and you put it right before finishing. Review shows what happened.",
  "lesson.note.notYet":
    "Not yet: {step} finished with a mistake still open. Go back to {step}, put it right and finish the step, and it ticks.",
  "lesson.ticked": "Ticked: {goal}. You finished {step} with no mistake left open.",
  "lesson.device": "On this device: {n} of {total} ticked in your last attempt.",
  "lesson.carryOn": "Carry on in the lab",
  "lesson.review.title": "What you learned",
  "lesson.review.from": "From this attempt’s own events. Nothing leaves this device.",
  "lesson.review.done": "{step} · ticked first time",
  "lesson.review.putRight": "{step} · put right",
  "lesson.review.notYet": "{step} · not yet: a mistake is still open",
  "lesson.review.todo": "{step} · not reached yet",
  "lesson.review.coach": "The coach",
  "lesson.review.closed": "You put it right, and the goal ticked when you finished {step}.",

  "lesson.simple-pendulum.build": "Hang a pendulum from a split cork in a clamp",
  "lesson.simple-pendulum.measure": "Time {swings} swings from the mark, counting from zero",
  "lesson.simple-pendulum.plot": "Plot T² against l and draw the best straight line",
  "lesson.simple-pendulum.analyse": "Find g from the slope of your line",
  "lesson.ohms-law.build": "Wire the circuit from its diagram",
  "lesson.ohms-law.measure": "Press the jockey, read both meters, then open the key",
  "lesson.ohms-law.plot": "Plot I against V",
  "lesson.ohms-law.analyse": "Find E and r from one straight line",
  "lesson.converging-lens.measure":
    "Find the sharpest image and read each holder at its centre mark",
  "lesson.converging-lens.tabulate": "Tabulate u and v, with 1/u and 1/v",
  "lesson.converging-lens.plot": "Plot 1/v against 1/u",
  "lesson.converging-lens.analyse": "Find f from where your line meets the axes",
  "lesson.converging-lens-pins.measure": "Remove the parallax between the image and the search pin",
  "lesson.converging-lens-pins.plot": "Plot xy against (x + y)",
  "lesson.converging-lens-pins.analyse": "Find f from the slope",
  "lesson.method-of-mixtures.build": "Set up a lagged calorimeter with its lid on",
  "lesson.method-of-mixtures.measure": "Stir, and read the highest temperature",
  "lesson.method-of-mixtures.plot": "Plot V against 1/T",
  "lesson.method-of-mixtures.analyse": "Find W from where the line meets the V axis",
  "lesson.method-of-mixtures-solid.build": "Weigh the solid, the calorimeter and the water first",
  "lesson.method-of-mixtures-solid.measure":
    "Move the hot solid across quickly, then read the highest temperature",
  "lesson.method-of-mixtures-solid.plot": "Plot θ against t",
  "lesson.method-of-mixtures-solid.analyse": "Find c from the heat given and taken",
} as const;
