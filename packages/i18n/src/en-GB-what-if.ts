/**
 * English (en-GB) messages for the What if panel (design/mockups/AI.dc.html, "What if").
 * Registered by importing "@pa/i18n/what-if" in the panel, which loads only when it is opened.
 * Copy follows AGENTS.md rule 6.
 */
export const enGBWhatIf = {
  "lab.whatIf.title": "What if",
  "lab.whatIf.bench": "Open on the bench",
  "lab.whatIf.benchNote": "Not marked, no report. Your practice run is kept.",
  "lab.whatIf.intro": "Change one thing at a time and see what the model predicts. Works offline.",
  "lab.whatIf.length": "Length",
  "lab.whatIf.gravity": "Gravity",
  "lab.whatIf.amplitude": "Amplitude",
  "lab.whatIf.mass": "Mass of the bob",
  "lab.whatIf.gravitySource": "g = {g} m s⁻² ({source}).",
  "lab.whatIf.predicts": "What the model predicts",
  "lab.whatIf.asSet": "As you set it",
  "lab.whatIf.yours": "Your what if",
  "lab.whatIf.period": "T = {t} s",
  "lab.whatIf.smallAngle": "At this swing the small-angle formula, T = 2π√(l/g), holds.",
  "lab.whatIf.exact":
    "Above 10° the small-angle formula no longer holds. The exact period is {percent} % longer than 2π√(l/g).",
  "lab.whatIf.mass.none": "The mass of the bob has no effect on the period.",
  "lab.whatIf.earthNote":
    "The Earth here is standard gravity, not your bench's: your bench's g is what you are measuring.",
  "lab.whatIf.model":
    "The model treats the string as light and not stretching, and the bob as a point, swinging in one plane.",

  // What if in the other practicals (FixExperiment board). Every number is a parameter.
  "whatIf.ohms-law.control.emf": "The cells’ e.m.f., E",
  "whatIf.ohms-law.control.r": "Their internal resistance, r",
  "whatIf.ohms-law.control.R": "The fixed resistor, R",
  "whatIf.ohms-law.quantity.I-first": "I with the jockey at 40 cm",
  "whatIf.ohms-law.quantity.V-first": "V with the jockey at 40 cm",
  "whatIf.ohms-law.quantity.I-last": "I with the jockey at 80 cm",
  "whatIf.ohms-law.quantity.V-last": "V with the jockey at 80 cm",
  "whatIf.ohms-law.quantity.E": "E, where the line meets the V axis",
  "whatIf.ohms-law.quantity.r": "r = −1 / slope",
  "whatIf.ohms-law.note.ammeterOver":
    "At {cm} cm the current would be past the ammeter’s full scale: the lab would not let you close the key.",
  "whatIf.ohms-law.note.voltmeterOver":
    "The terminal p.d. would be past the voltmeter’s full scale.",
  "whatIf.ohms-law.note.line":
    "However you set them, the readings fall on one line: I = (E − V) / r. A bigger r makes it less steep.",
  "whatIf.ohms-law.model":
    "The model is the lab’s circuit, with the meters’ own resistances. A cell that runs down is not offered here.",
  "whatIf.lens.control.u": "Object distance, u",
  "whatIf.lens.control.f": "Lens",
  "whatIf.lens.option.f.10": "f = 10 cm",
  "whatIf.lens.option.f.15": "f = 15 cm",
  "whatIf.lens.option.f.20": "f = 20 cm",
  "whatIf.lens.quantity.v": "Image distance, v",
  "whatIf.lens.quantity.m": "Magnification, v / u",
  "whatIf.lens.note.atF":
    "The object is at the focal point: the rays leave the lens parallel, so there is no image anywhere.",
  "whatIf.lens.note.virtual":
    "The object is inside the focal length: the rays leave the lens spreading out, so no screen can catch the image. Look through the lens to see it, upright and larger.",
  "whatIf.lens.note.larger": "A real image, upside down and larger than the object.",
  "whatIf.lens.note.smaller": "A real image, upside down and smaller than the object.",
  "whatIf.lens.note.same": "u = 2f: a real image, upside down and the same size as the object.",
  "whatIf.lens.note.offBench":
    "The image would be {cm} cm along the bench, past its metre: you could not reach it with the screen.",
  "whatIf.lens.model":
    "The model is a thin lens: u and v from the lens’s centre. A thick lens’s own blur and colour fringes are not shown here.",
  "whatIf.water.control.V": "Cold water, V",
  "whatIf.water.control.hot": "The hot water’s temperature",
  "whatIf.water.control.room": "The room and the cold water",
  "whatIf.water.quantity.final": "The highest temperature",
  "whatIf.water.quantity.T": "Rise of the cold water, T",
  "whatIf.water.note.rise": "Read to 0.1 °C, this rise is known to about {percent}%.",
  "whatIf.water.note.W":
    "The calorimeter’s water equivalent W does not change: it is the calorimeter’s own.",
  "whatIf.water.model":
    "The model shares the heat with no loss. In the lab a little is lost, most of all without the lid.",
  "whatIf.solid.control.c": "The metal",
  "whatIf.solid.option.c.copper": "Copper",
  "whatIf.solid.option.c.brass": "Brass",
  "whatIf.solid.option.c.iron": "Iron",
  "whatIf.solid.option.c.aluminium": "Aluminium",
  "whatIf.solid.control.mass": "The solid’s mass",
  "whatIf.solid.control.water": "Water in the calorimeter",
  "whatIf.solid.quantity.final": "The highest temperature",
  "whatIf.solid.quantity.T": "Rise of the water",
  "whatIf.solid.note.rise": "Read to 0.1 °C, this rise is known to about {percent}%.",
  "whatIf.solid.model":
    "The model shares the heat with no loss, the solid going in at 100 °C. In the lab it cools a little on the way.",
} as const;
