/**
 * English (en-GB) messages for the method of mixtures that the lab shows from Build on: measuring, and the coach's
 * findings. The lab loads them at Predict, so its first visit does not download them (the lab's
 * JavaScript budget); the pages register them with the rest. Registered by "@pa/i18n/method-of-mixtures-later".
 */
export const enGBMethodOfMixturesLater = {
  "experiments.method-of-mixtures.measure.title": "Read the highest temperature",
  "experiments.method-of-mixtures.measure.why":
    "Heat the beaker to {hotAt} °C and pour it in at once. Stir all the time and watch the thermometer: it rises quickly, stops, then falls slowly as the mixture loses heat to the room. Read it when it stops rising.",
  "experiments.method-of-mixtures.measure.heat": "Heat the beaker to {hotAt} °C",
  "experiments.method-of-mixtures.measure.heated":
    "The water in the beaker is at {hotAt} °C. Pour it in now: it cools while it waits.",
  "experiments.method-of-mixtures.measure.pour": "Pour the hot water in",
  "experiments.method-of-mixtures.measure.stir": "Stir",
  "experiments.method-of-mixtures.measure.stirring": "Stirring",
  "experiments.method-of-mixtures.measure.take": "Take this reading",
  "experiments.method-of-mixtures.measure.empty": "Empty the calorimeter for the next volume",
  "experiments.method-of-mixtures.measure.readings": "Readings so far",
  "experiments.method-of-mixtures.measure.none":
    "None yet. The question sets V = 40, 50, 60 and 70 cm³.",
  "experiments.method-of-mixtures.measure.reading":
    "V = {v} cm³: {start} °C to {highest} °C, a rise of {rise} °C",
  "experiments.method-of-mixtures.measure.cannot": "Pour the hot water in first.",
  "experiments.method-of-mixtures.measure.thermometer": "Thermometer",
  "experiments.method-of-mixtures.measure.since": "Since you poured",
  "experiments.method-of-mixtures.measure.trace": "The thermometer since you poured",
  "experiments.method-of-mixtures.measure.traceLabel":
    "The thermometer against time since pouring, up to {t} s: {reading} °C now",
  "experiments.method-of-mixtures.measure.rising": "Still rising",
  "experiments.method-of-mixtures.measure.stopped": "Stopped rising",
  "experiments.method-of-mixtures.measure.eyeLevel":
    "Read with your eye level with the top of the mercury. The thermometer reads to 0.1 °C.",
  "experiments.method-of-mixtures.measure.rise": "The rise T is {highest} − {start} = {rise} °C.",
  "experiments.method-of-mixtures.measure.stillRising.title": "It is still rising",
  "experiments.method-of-mixtures.measure.stillRising.detail":
    "The thermometer rose {celsius} °C in the last 10 s. Keep stirring and keep watching: read it when it stops rising, just before it starts to fall.",
  "experiments.method-of-mixtures.measure.atHighest":
    "The thermometer has stopped rising at {reading} °C, {t} s after you poured. That is the highest temperature the mixture reaches: write it down.",
  "experiments.method-of-mixtures.measure.unstirred.title": "The mixture is not being stirred",
  "experiments.method-of-mixtures.measure.unstirred.detail":
    "The hot water is staying near the top, so the water by the bulb is warming slowly: {reading} °C after {t} s. Left like this, the thermometer would not reach its highest for {minutes} minutes, and then {celsius} °C lower than stirred, because heat goes to the room while it waits.",
  "experiments.method-of-mixtures.measure.unstirred.demonstrate":
    "Stir gently all the time from the moment you pour, so the hot and cold water mix in seconds. Empty the calorimeter and try this volume again.",
  "experiments.method-of-mixtures.measure.watch": "Watch the thermometer rise",
  "experiments.method-of-mixtures.measure.watchText":
    "Stir gently all the time, and watch the thermometer. It rises quickly, then stops, then falls slowly as the mixture loses heat to the room.",
  "experiments.method-of-mixtures.measure.stirTitle": "Stir the mixture",
  "experiments.method-of-mixtures.measure.step1":
    "{v} cm³ of cold water in the calorimeter, at {start} °C",
  "experiments.method-of-mixtures.measure.step2":
    "Pour in the {hot} cm³ of hot water at {hotAt} °C, and stir",
  "experiments.method-of-mixtures.measure.step3":
    "Read the highest temperature the thermometer reaches",
  "experiments.method-of-mixtures.measure.V": "V",
  "experiments.method-of-mixtures.measure.starting": "Starting",
  "experiments.method-of-mixtures.measure.now": "Now",
  "findings.mixtures.wrongGraph.title": "Plot V against 1/T",
  "findings.mixtures.wrongGraph.detail":
    "Your graph is {y} against {x}. V against T is a curve. V against 1/T is a straight line, and where it meets the V axis, V = −(50 + W): that is how the question finds the calorimeter's water equivalent.",
  "findings.mixtures.wrongGraph.demonstrate":
    "Choose 1/T for the axis along the bottom and V for the axis up the side.",
  "findings.mixtures.readBeforePeak.title": "You read the thermometer before it stopped rising",
  "findings.mixtures.readBeforePeak.detail":
    "In {count} reading(s) the thermometer was still rising. You read it {seconds} s after pouring; it went on rising for {peakSeconds} s and reached {celsius} °C more.",
  "findings.mixtures.readBeforePeak.demonstrate":
    "Keep stirring and keep watching the thermometer. Read it when it stops rising, just before it starts to fall.",
  "findings.mixtures.notStirred.title": "The mixture was not stirred",
  "findings.mixtures.notStirred.detail":
    "In {count} reading(s) the hot water stayed near the top, and the water by the bulb warmed slowly while heat went to the room. The highest reading is {celsius} °C lower than with stirring.",
  "findings.mixtures.notStirred.demonstrate":
    "Stir gently all the time from the moment you pour, so the hot and cold water mix in seconds.",
  "findings.mixtures.notCovered.title": "The calorimeter was not covered",
  "findings.mixtures.notCovered.detail":
    "In {count} reading(s) the lid was off, so the mixture lost heat to the room eight times as fast. The highest reading is {celsius} °C lower than with the lid on.",
  "findings.mixtures.notCovered.demonstrate":
    "Put the lid on as soon as the hot water is in, and stir through the hole in it.",
  "findings.mixtures.slowPour.title": "The hot water waited before it was poured",
  "findings.mixtures.slowPour.detail":
    "In {count} reading(s) the hot water stood in the beaker for up to {seconds} s, so it had cooled to {hot} °C when it went in. The highest reading is {celsius} °C lower than with the water poured at once.",
  "findings.mixtures.slowPour.demonstrate":
    "Have the calorimeter ready, then pour the hot water in quickly the moment it is hot enough.",
  "findings.mixtures.thermometerAtAngle.title": "The thermometer was read at an angle",
  "findings.mixtures.thermometerAtAngle.detail":
    "You read the thermometer {angle}° off square-on. The mercury sits behind the scale, so the reading is out by {celsius} °C.",
  "findings.mixtures.thermometerAtAngle.demonstrate":
    "Bring your eye level with the top of the mercury, so the scale's mark is straight in front of it.",
  "findings.mixtures.cylinderAtAngle.title": "The measuring cylinder was read at an angle",
  "findings.mixtures.cylinderAtAngle.detail":
    "You read the measuring cylinder {angle}° from level, so the water you measured is out by {cm3} cm³ from what you wrote down.",
  "findings.mixtures.cylinderAtAngle.demonstrate":
    "Stand the cylinder on the bench and read the bottom of the curved surface with your eye level with it.",
  "experiments.method-of-mixtures.measure.table.caption": "Your readings, one row each",
  "experiments.method-of-mixtures.measure.table.v": "V / cm³",
  "experiments.method-of-mixtures.measure.table.start": "θ₀ / °C",
  "experiments.method-of-mixtures.measure.table.highest": "θ / °C",
} as const;
