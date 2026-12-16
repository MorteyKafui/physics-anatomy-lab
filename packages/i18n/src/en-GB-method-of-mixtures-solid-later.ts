/**
 * English (en-GB) messages for the method of mixtures with a hot solid that the lab shows from Build on: measuring, and the coach's
 * findings. The lab loads them at Predict, so its first visit does not download them (the lab's
 * JavaScript budget); the pages register them with the rest. Registered by "@pa/i18n/method-of-mixtures-solid-later".
 */
export const enGBMethodOfMixturesSolidLater = {
  "experiments.method-of-mixtures-solid.measure.moveTitle": "Move it across quickly",
  "experiments.method-of-mixtures-solid.measure.moveText":
    "The solid has been in the boiling water long enough to be at 100 °C. Lift it out, shake it, carry it across in a few seconds, and lower it in.",
  "experiments.method-of-mixtures-solid.measure.readTitle": "Read the highest",
  "experiments.method-of-mixtures-solid.measure.wetTitle": "Boiling water went in",
  "experiments.method-of-mixtures-solid.measure.readText":
    "Stir all the time and read the thermometer every minute. It rises to its highest within two minutes, then falls slowly.",
  "experiments.method-of-mixtures-solid.measure.step1":
    "Weigh the solid, the calorimeter, and the calorimeter with water",
  "experiments.method-of-mixtures-solid.measure.step2":
    "Move the solid from the boiling water into the calorimeter, quickly",
  "experiments.method-of-mixtures-solid.measure.step3":
    "Stir, and read the thermometer every minute until it falls",
  "experiments.method-of-mixtures-solid.measure.fallen.title": "It has started to fall",
  "experiments.method-of-mixtures-solid.measure.fallen.detail":
    "The highest you read is {highest} °C: that is T. Take this reading.",
  "experiments.method-of-mixtures-solid.measure.wet.title": "Boiling water went in with the solid",
  "experiments.method-of-mixtures-solid.measure.wet.detail":
    "About {grams} g of boiling water clung to the solid and went in too. Its heat counts as the solid's, so c will come out about {percent}% too large.",
  "experiments.method-of-mixtures-solid.measure.wet.demonstrate":
    "Lift the solid out and give it a quick shake over the beaker before moving it across. Empty the calorimeter and try again.",
  "experiments.method-of-mixtures-solid.measure.take": "Take this reading",
  "experiments.method-of-mixtures-solid.measure.weighFirst":
    "Weigh the solid, the calorimeter empty and with its water first.",
  "experiments.method-of-mixtures-solid.measure.again": "Empty the calorimeter for another run",
  "experiments.method-of-mixtures-solid.measure.runs": "Runs so far",
  "experiments.method-of-mixtures-solid.measure.run": "Run {n}: from {start} °C to {highest} °C",
  "experiments.method-of-mixtures-solid.measure.none":
    "None yet. The solid's metal is named when you have found c.",
  "findings.mixturesSolid.wrongGraph.title": "Plot θ against t",
  "findings.mixturesSolid.wrongGraph.detail":
    "Your graph is {y} against {x}. θ against t shows the temperature rising to its highest and then falling, which is how the question finds T.",
  "findings.mixturesSolid.wrongGraph.demonstrate":
    "Choose t for the axis along the bottom and θ for the axis up the side.",
  "findings.mixturesSolid.readBeforePeak.title":
    "You read the thermometer before it stopped rising",
  "findings.mixturesSolid.readBeforePeak.detail":
    "In {count} run(s) the thermometer was still rising. You took the highest {seconds} s after the solid went in; it went on rising for {peakSeconds} s and reached {celsius} °C more.",
  "findings.mixturesSolid.readBeforePeak.demonstrate":
    "Keep stirring and reading every minute until the reading stops rising and starts to fall. The highest is the one before it falls.",
  "findings.mixturesSolid.slowTransfer.title": "The solid took too long to move across",
  "findings.mixturesSolid.slowTransfer.detail":
    "In {count} run(s) the solid was in the air for up to {seconds} s, so it went in at {entry} °C, not 100 °C. That makes c {percent}% off.",
  "findings.mixturesSolid.slowTransfer.demonstrate":
    "Have the calorimeter ready beside the beaker, and move the solid across in a few seconds.",
  "findings.mixturesSolid.waterCarried.title": "Boiling water went in with the solid",
  "findings.mixturesSolid.waterCarried.detail":
    "In {count} run(s) about {grams} g of boiling water clung to the solid and went in too. Its heat counts as the solid's, so c comes out {percent}% too large.",
  "findings.mixturesSolid.waterCarried.demonstrate":
    "Lift the solid out and give it a quick shake over the beaker before moving it across.",
  "findings.mixturesSolid.splashed.title": "Water splashed out of the calorimeter",
  "findings.mixturesSolid.splashed.detail":
    "In {count} run(s) the solid was dropped in and about {grams} g of water splashed out. Less water took the heat than you weighed, so c comes out {percent}% off.",
  "findings.mixturesSolid.splashed.demonstrate":
    "Lower the solid in gently on its thread, so no water splashes out.",
  "findings.mixturesSolid.notStirred.title": "The water was not stirred",
  "findings.mixturesSolid.notStirred.detail":
    "In {count} run(s) the solid shared its heat slowly, the highest came after about {minutes} minutes, and heat went to the room meanwhile. That makes c {percent}% off.",
  "findings.mixturesSolid.notStirred.demonstrate":
    "Stir gently all the time from the moment the solid goes in.",
  "findings.mixturesSolid.notCovered.title": "The calorimeter was not covered",
  "findings.mixturesSolid.notCovered.detail":
    "In {count} run(s) the lid was off, so the mixture lost heat to the room eight times as fast. That makes c {percent}% off.",
  "findings.mixturesSolid.notCovered.demonstrate":
    "Put the lid on as soon as the solid is in, and stir through the hole in it.",
  "findings.mixturesSolid.thermometerAtAngle.title": "The thermometer was read at an angle",
  "findings.mixturesSolid.thermometerAtAngle.detail":
    "You read the thermometer {angle}° off square-on. The mercury sits behind the scale, so the reading is out by {celsius} °C.",
  "findings.mixturesSolid.thermometerAtAngle.demonstrate":
    "Bring your eye level with the top of the mercury, so the scale's mark is straight in front of it.",
} as const;
