// The singing flask: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.helmholtz-resonator.apparatus.title": "The singing flask",
  "sim.tour.helmholtz-resonator.apparatus.text":
    "A round-bottom flask with a loudspeaker over its mouth, driven by a signal generator. Drag across the bench to tune the generator. The left and right arrow keys tune it, and up and down pour water in or out.",
  "sim.tour.helmholtz-resonator.change.title": "Water, generator and room",
  "sim.tour.helmholtz-resonator.change.text":
    "Pour water in, tune the generator, or warm the room. Play the note and listen: at resonance the flask sings loudly and the meter's needle swings up.",
  "sim.tour.helmholtz-resonator.see.title": "See the air spring",
  "sim.tour.helmholtz-resonator.see.text":
    "Show the plug of air bouncing in the neck, and the bulb's air squeezed (warm) and stretched (cool) beneath it.",
  "sim.tour.helmholtz-resonator.time.title": "Slow time down",
  "sim.tour.helmholtz-resonator.time.text":
    "The air bounces hundreds of times a second. At 1000× slower you can watch the plug and the speaker's cone move.",
  "sim.tour.helmholtz-resonator.graph.title": "Loudness against the note",
  "sim.tour.helmholtz-resonator.graph.text":
    "The curve is how loudly the flask answers each note; the red point is the generator. The other graph shows where that peak sits for every volume of air in the bulb.",

  "hz.name": "Singing flask",
  "hz.on": "a Helmholtz resonator",
  "hz.question": "Why does a bottle hum?",
  "hz.lead":
    "The plug of air in the neck bounces on the air inside, like a weight on a spring. At one note it bounces most.",
  "hz.watch": "% of its loudest",
  "hz.part.flask": "Round-bottom flask, 500 ml",
  "hz.part.water": "Water and the air above it",
  "hz.part.cork": "Cork ring",
  "hz.part.stand": "Retort stand, clamp and boss arm",
  "hz.part.speaker": "Loudspeaker",
  "hz.part.generator": "Signal generator",
  "hz.part.cylinder": "Measuring cylinder",
  "hz.part.meter": "Sound-level meter",
  "hz.water": "Water in the flask",
  "hz.frequency": "Note from the loudspeaker, f",
  "hz.temperature": "Room temperature, θ",
  "hz.play": "Play the note",
  "hz.tune": "Tune to resonance",
  "hz.walk.lead":
    "The formula f₀ = (c/2π)√(A/VL′) takes the air in the neck as a solid plug. Change the neck's width and find where that stops being true.",
  "hz.walk.label": "How wide the neck is, d",
  "hz.walk.formula": "The formula, f₀ = (c/2π)√(A/VL′)",
  "hz.walk.full": "The full model, the neck as a short pipe",
  "hz.walk.step": "one {f} Hz step of the generator's dial",
  "hz.walk.steps": "steps of the dial",
  "hz.walk.neck": "The air in the neck squeezes as well as moves",
  "hz.walk.neck.words": "The neck holds a share of the springy air, which lowers the note {f} Hz",
  "hz.walk.damp": "The note dies away",
  "hz.walk.damp.words": "Damping lowers the note {f} Hz",
  "hz.walk.try":
    "Narrow the flask's neck in Where the model breaks until the formula holds. Is this flask's own neck narrow enough?",
  "hz.walk.try.why":
    "The edge is at {x}, with this water and air. This flask's own neck is {own} cm wide.",
  "hz.unit.cm": "cm",
  "hz.unit.cmName": "centimetres",
  "hz.unit.cm3": "cm³",
  "hz.unit.cm3Name": "cubic centimetres",
  "hz.unit.hz": "Hz",
  "hz.unit.hzName": "hertz",
  "hz.unit.c": "°C",
  "hz.unit.cName": "degrees Celsius",
  "hz.layer.plug": "The plug of air in the neck (enlarged)",
  "hz.layer.spring": "The air spring: squeezed and stretched",
  "hz.layer.labels": "Labels on the parts",
  "hz.read.speed": "Speed of sound, c = √(γRT/M)",
  "hz.read.air": "Air in the bulb, V",
  "hz.read.neck": "Neck, A and L′ = L + 1.46r",
  "hz.read.neckValue": "A = {a} cm², L′ = {l} cm",
  "hz.read.f0": "The flask's note, f₀ = (c/2π)√(A/VL′)",
  "hz.read.inverse": "1/f₀², the calibration",
  "hz.read.loudness": "Loudness at the mouth",
  "hz.read.match": "The generator and the flask",
  "hz.read.on": "In resonance: the flask sings",
  "hz.read.below": "Below the flask's note",
  "hz.read.above": "Above the flask's note",
  "hz.time.note":
    "At real time the air moves too fast to see; slow time down to watch the plug bounce.",
  "hz.loud.name": "Loudness",
  "hz.loud.title": "Loudness against the note",
  "hz.loud.x": "Note from the loudspeaker, f / Hz",
  "hz.loud.y": "Loudness",
  "hz.loud.caption": "The flask answers one note, and its neighbours a little.",
  "hz.loud.label":
    "A curve with one narrow peak: how loudly the flask answers each note, with this much water; the current point is at f = {x} hertz, loudness {y}",
  "hz.graph.name": "The flask's note",
  "hz.graph.title": "The flask's own note against the air inside",
  "hz.graph.caption":
    "f₀ ∝ 1/√V: a quarter of the air doubles the note. The generator is at {f} Hz.",
  "hz.graph.x": "V / cm³",
  "hz.graph.y": "f₀ / Hz",
  "hz.graph.label":
    "A curve falling as one over the square root of V: the flask's note against the air in the bulb; the current point is at V = {v} cubic centimetres, f₀ = {f} hertz",
  "hz.try.sing": "Move the note until the flask sings. Watch the number, and the meter's needle.",
  "hz.try.sing.why":
    "At f₀ the plug of air bounces in step with the speaker: each push lands just as the air spring sends it back, so the motion builds up about {q} times.",
  "hz.try.again": "Pour in, or pour out, 50 cm³ of water or more. Then find the note it sings now.",
  "hz.try.again.why":
    "It sang at {f0} Hz with {v0} cm³ of air inside; now it sings at {f} Hz with {v} cm³. Less air is a stiffer spring, so it bounces faster.",
  "hz.try.double": "Pour in water until the flask's note is twice as high. How much air is left?",
  "hz.try.double.why":
    "A quarter of the air doubles the note: f₀ ∝ 1/√V, so the spring of air is four times as stiff. With this flask, V = {v} cm³ sings at {f} Hz.",
  "hz.try.warm": "Make the flask sing, then warm the room by 10 °C or more. Does it still sing?",
  "hz.try.warm.why":
    "Its note rose from {a} Hz to {b} Hz: sound is faster in warmer air, so the spring of air works faster too (c ∝ √T).",
  "hz.why":
    "The air in the neck is a plug that can move; the air shut in the bulb is a spring. Push the plug in and the bulb's air squeezes and pushes it back out, so it bounces at its own frequency. When the speaker pushes at that frequency, each push adds to the bounce and the flask sings. Less air in the bulb makes a stiffer spring and a higher note.",
  "hz.figure.label":
    "Singing flask. Drag across the bench, or use the left and right arrow keys, to tune the generator: 1 Hz a press, 10 Hz with Shift. Up and down pour water in or out. Space or Enter plays the note.",
  "hz.figure.value": "{f} Hz; the flask sings at {f0} Hz",
  "hz.figure.hint": "Drag across to tune · Space plays the note",
  "hz.readout.on": "f {f} Hz · resonance, f₀ = {f0} Hz",
  "hz.readout.off": "f {f} Hz · {db} dB",
  "hz.said.higher": "higher",
  "hz.said.lower": "lower",
  "hz.said.play": "The speaker plays {f} Hz. The flask's own note is {side}.",
  "hz.said.loud": "The flask sings loudly: {f} Hz is its note.",
  "hz.said.tuned": "Tuned to the flask's note, {f} Hz.",
  "hz.figure.covered": "The generator plays {f} hertz. A cloth hides the water.",
  "hz.formula.note":
    "The flask's own note, from its sizes in metres: c is the speed of sound, A how wide the neck is inside, L′ how long, and V how much air is shut in.",
  "hz.formula.mass":
    "Now the same as a weight on a spring. The weight is the plug of air in the neck: how dense air is, times the plug's volume.",
  "hz.formula.spring":
    "The spring is the air shut in the bulb: how hard it pushes back for each metre the plug moves. p is the air's pressure. Less air makes a stiffer spring.",
  "hz.formula.both": "The same formula as any weight on a spring. It gives the same note.",
  "hz.row.air": "Air shut in the bulb, V",
  "hz.row.plug": "The plug's mass, m",
  "hz.row.speaker": "The loudspeaker plays",
  "hz.row.matches": "the flask's own note",
  "hz.row.off": "{f} Hz away",
  "hz.happens.sings": "In step: the flask sings",
  "hz.happens.sings.why":
    "Each push from the loudspeaker comes just as the plug is ready to go with it, so its bounce builds up until the flask is loud.",
  "hz.happens.below": "The loudspeaker plays too low",
  "hz.happens.below.why":
    "It pushes more slowly than the plug would bounce by itself, so the plug only follows, and barely moves.",
  "hz.happens.above": "The loudspeaker plays too high",
  "hz.happens.above.why":
    "It pushes faster than the plug can answer, so the pushes work against each other, and the plug barely moves.",
  "hz.puzzle.water": "How much water is under the cloth?",
  "hz.puzzle.water.ask":
    "A cloth hides the flask, and somebody has poured water in. Find the note it sings, and work out how much water there is. Empty, this flask holds {all} cm³ of air.",
  "hz.puzzle.water.hint.sing":
    "Move the note from the loudspeaker until the number at the top is close to 100. That is the flask's own note.",
  "hz.puzzle.water.hint.quarter":
    "At {t} °C the flask sings {f} Hz with {V} cm³ of air in it. The note goes as 1 ÷ √V, so half the note means four times the air.",
  "hz.puzzle.water.hint.all": "Air = {V} × ({f} ÷ your note)². Then water = {all} − air.",
  "hz.puzzle.water.why":
    "It sings at {f} Hz, which takes {V} cm³ of air. The empty flask holds {all}, so {w} cm³ of it is water. Its sound can measure the inside of anything with a neck.",
  "hz.puzzle.pour": "Pour in more water: what happens to the note?",
  "hz.puzzle.pour.ask":
    "The flask has 100 cm³ of water in it. You pour in 300 cm³ more. What happens to the note it sings?",
  "hz.puzzle.pour.up": "It goes up",
  "hz.puzzle.pour.same": "It stays the same",
  "hz.puzzle.pour.down": "It goes down",
  "hz.puzzle.pour.why":
    "There is less air to squeeze, so it makes a stiffer spring, and the same plug bounces faster. You can hear it in any bottle as it fills up.",
} as const;

addMessages(words);
