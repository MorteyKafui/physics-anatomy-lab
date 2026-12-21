/**
 * English (en-GB) messages for right and wrong on the bench, Tricky steps and step times
 * (design/mockups/GoodBadLabels.dc.html). Registered by importing "@pa/i18n/bench-labels" in the
 * lab's labels, which load after the bench, so the lab's first download does not carry them. The
 * numbers are the parameters each practical's labels module works out from packages/physics.
 */
export const enGBBenchLabels = {
  "lab.labels.heading": "Right and wrong, on the bench",
  "lab.labels.hint": "The numbers come from the physics model. Each label is pinned to its part.",
  "lab.labels.hide": "Hide the labels",
  "lab.labels.show": "Show the labels",
  "lab.labels.right": "Right",
  "lab.labels.wrong": "Wrong",
  "lab.labels.pin": "Label {n}: {title}",
  "lab.steps.tricky": "Tricky",
  "lab.steps.minutes": "About {n} min",
  "lab.steps.minutesSaid": "about {n} minutes",
  "lab.steps.total": "About {n} min in all",
  "lab.tricky.heading": "Tricky: {step}",
  "lab.tricky.intro":
    "Candidates often lose marks on this step, in WASSCE and in class. The usual ways:",
  "lab.tricky.labels": "The labels on the bench show each right way beside its wrong way.",

  "lab.labels.simple-pendulum.count.title": "Counting the swings",
  "lab.labels.simple-pendulum.count.good": "Count “0” as the bob passes the mark",
  "lab.labels.simple-pendulum.count.goodValue": "{n} swings in {t} s, g = {g} m s⁻²",
  "lab.labels.simple-pendulum.count.bad": "Count “1” as you start",
  "lab.labels.simple-pendulum.count.badValue": "{t} s for “{n}”, g = {g} m s⁻²",
  "lab.labels.simple-pendulum.count.why": "You timed one swing fewer than you divide by.",
  "lab.labels.simple-pendulum.swing.title": "How far it swings",
  "lab.labels.simple-pendulum.swing.good": "Less than 10° ({deg}° here)",
  "lab.labels.simple-pendulum.swing.goodValue": "T = {T} s, g = {g} m s⁻²",
  "lab.labels.simple-pendulum.swing.bad": "{deg}° to the side",
  "lab.labels.simple-pendulum.swing.badValue": "T = {T} s, g = {g} m s⁻²",
  "lab.labels.simple-pendulum.swing.why": "T = 2π√(l/g) holds only for small swings.",

  "lab.labels.ohms-law.key.title": "The key between readings",
  "lab.labels.ohms-law.key.good": "Open it after each reading",
  "lab.labels.ohms-law.key.goodValue": "r = {r} Ω, E = {E} V",
  "lab.labels.ohms-law.key.bad": "Leave it closed all the way",
  "lab.labels.ohms-law.key.badValue": "r = {r} Ω, E = {E} V",
  "lab.labels.ohms-law.key.why": "The cells run down while current flows, so each later V is low.",

  "lab.labels.converging-lens.sharp.title": "Finding the sharp image",
  "lab.labels.converging-lens.sharp.good": "Move the screen both ways; take the middle",
  "lab.labels.converging-lens.sharp.goodValue": "u = {u} cm, v = {v} cm, f = {f} cm",
  "lab.labels.converging-lens.sharp.bad": "Stop at the first clear image",
  "lab.labels.converging-lens.sharp.badValue": "u = {u} cm, v = {v} cm, f = {f} cm",
  "lab.labels.converging-lens.sharp.why": "It looks sharp there, but it is not the sharpest place.",

  "lab.labels.converging-lens-pins.parallax.title": "No parallax",
  "lab.labels.converging-lens-pins.parallax.good": "Move the pin until the tips move together",
  "lab.labels.converging-lens-pins.parallax.goodValue": "v = {v} cm, f = {f} cm",
  "lab.labels.converging-lens-pins.parallax.bad": "Stop with the pin 2 cm short",
  "lab.labels.converging-lens-pins.parallax.badValue": "v = {v} cm, f = {f} cm",
  "lab.labels.converging-lens-pins.parallax.why":
    "The tips still part by {apart}′ as your head moves.",

  "lab.labels.method-of-mixtures.lid.title": "The lid",
  "lab.labels.method-of-mixtures.lid.good": "Lid on",
  "lab.labels.method-of-mixtures.lid.goodValue": "Highest {theta} °C",
  "lab.labels.method-of-mixtures.lid.bad": "Lid off",
  "lab.labels.method-of-mixtures.lid.badValue": "Highest {theta} °C",
  "lab.labels.method-of-mixtures.lid.why": "An open calorimeter loses heat eight times as fast.",
  "lab.labels.method-of-mixtures.stir.title": "Stirring",
  "lab.labels.method-of-mixtures.stir.good": "Stir until it stops rising",
  "lab.labels.method-of-mixtures.stir.goodValue": "Highest {theta} °C, {s} s after the pour",
  "lab.labels.method-of-mixtures.stir.bad": "Leave it unstirred",
  "lab.labels.method-of-mixtures.stir.badValue": "Highest {theta} °C, {min} min after",
  "lab.labels.method-of-mixtures.stir.why": "Heat leaks out while the water mixes by itself.",

  "lab.labels.method-of-mixtures-solid.shake.title": "Moving the solid across",
  "lab.labels.method-of-mixtures-solid.shake.good": "Shake it, then lower it in at once",
  "lab.labels.method-of-mixtures-solid.shake.goodValue": "c = {c} J kg⁻¹ K⁻¹",
  "lab.labels.method-of-mixtures-solid.shake.bad": "Put it in without shaking it",
  "lab.labels.method-of-mixtures-solid.shake.badValue": "c = {c} J kg⁻¹ K⁻¹",
  "lab.labels.method-of-mixtures-solid.shake.why":
    "The boiling water it carries in adds heat of its own.",

  "lab.tricky.simple-pendulum.measure":
    "Counting “1” as the stopwatch starts: one swing short. Swings wider than 10°. Timing too few swings.",
  "lab.tricky.simple-pendulum.plot":
    "Plotting T against l instead of T² against l. Scales that fill less than half the page.",
  "lab.tricky.ohms-law.build":
    "The voltmeter joined across the resistor instead of across the cells. Leads to the wrong terminals.",
  "lab.tricky.ohms-law.measure":
    "Leaving the key closed between readings. Sliding the jockey along the wire. Reading a meter at an angle.",
  "lab.tricky.converging-lens.measure":
    "Taking a blurred image as sharp. Reading a holder’s edge instead of its centre mark.",
  "lab.tricky.converging-lens.analyse":
    "1/u and 1/v worked out in the wrong units. The intercept is 1/f, not f.",
  "lab.tricky.converging-lens-pins.measure":
    "Stopping before the parallax has gone. Looking from off the axis.",
  "lab.tricky.converging-lens-pins.analyse":
    "1/u and 1/v worked out in the wrong units. The intercept is 1/f, not f.",
  "lab.tricky.method-of-mixtures.measure":
    "Reading before the highest temperature. Not stirring. The lid left off.",
  "lab.tricky.method-of-mixtures.analyse":
    "Heat lost and heat gained not set equal. The calorimeter left out of the sum.",
  "lab.tricky.method-of-mixtures-solid.measure":
    "A slow move across. Boiling water carried in. Reading before the highest temperature.",
  "lab.tricky.method-of-mixtures-solid.analyse":
    "Heat lost and heat gained not set equal. The calorimeter left out of the sum.",
} as const;
