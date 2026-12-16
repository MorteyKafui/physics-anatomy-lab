/**
 * English (en-GB) messages for the method of mixtures thermometer drill. Registered by the drill
 * itself, which loads only before the first reading, so the first visit does not download them
 * (the lab's JavaScript budget).
 */
export const enGBMixturesDrill = {
  "experiments.mixtures.drill.title": "Read the thermometer without parallax",
  "experiments.mixtures.drill.text":
    "The thermometer's divisions are 1 °C apart: you read the tenths by eye. Practise at temperatures this bench will really show.",
  "experiments.mixtures.drill.faceLabel": "The thermometer close up, seen with the eye {eye}",
  "experiments.mixtures.drill.eyeLabel": "Where your eye is",
  "experiments.mixtures.drill.eye.above": "Eye above",
  "experiments.mixtures.drill.eye.level": "Eye level",
  "experiments.mixtures.drill.eye.below": "Eye below",
  "experiments.mixtures.drill.step1":
    "Bring your eye level with the top of the mercury. From above or below, it seems to sit at another division.",
  "experiments.mixtures.drill.step2":
    "Find the last whole degree below the top, then judge the tenths to it: each tenth is {least} °C.",
  "experiments.mixtures.drill.step3": "Write the reading in °C to one decimal place.",
  "experiments.mixtures.drill.ask": "What does the thermometer read?",
  "experiments.mixtures.drill.result.right.title": "Right, and read without parallax",
  "experiments.mixtures.drill.result.right.text":
    "{value} °C, with your eye level with the mercury.",
  "experiments.mixtures.drill.result.short.title": "Right value, now write it to the least count",
  "experiments.mixtures.drill.result.short.text":
    "The thermometer is read to 0.1 °C, so write one decimal place: {value} °C.",
  "experiments.mixtures.drill.result.wrong.title": "Not quite",
  "experiments.mixtures.drill.result.wrong.text":
    "Find the last whole degree below the top of the mercury, then judge the tenths to it.",
  "experiments.mixtures.drill.result.parallax.title": "Your eye is not level with the mercury",
  "experiments.mixtures.drill.result.parallax.text":
    "From above or below the column seems about {celsius} °C from where it is. Choose Eye level, then read again.",
} as const;
