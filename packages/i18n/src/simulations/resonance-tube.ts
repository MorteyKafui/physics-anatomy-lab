// The resonance tube: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.resonance-tube.apparatus.title": "The resonance tube",
  "sim.tour.resonance-tube.apparatus.text":
    "A glass tube, closed at the bottom by water. Drag up or down to raise or lower the reservoir, and the water in the tube with it. Click to strike the fork over the mouth. Beside it is the same air, magnified, with a sound meter and a ruler to pick up.",
  "sim.tour.resonance-tube.change.title": "Water, fork and room",
  "sim.tour.resonance-tube.change.text":
    "Change the length of the air column, the fork, or the room's temperature. Strike the fork and listen: at a resonance the tube booms.",
  "sim.tour.resonance-tube.see.title": "See the air move",
  "sim.tour.resonance-tube.see.text":
    "Show the standing wave in the tube, the air itself, its nodes (N) and antinodes (A), and the end correction above the mouth.",
  "sim.tour.resonance-tube.time.title": "Slow time down",
  "sim.tour.resonance-tube.time.text":
    "The air moves hundreds of times a second. At 1000× slower you can watch it move up and down the tube.",
  "sim.tour.resonance-tube.graph.title": "Loudness against length",
  "sim.tour.resonance-tube.graph.text":
    "The line is how loudly the tube answers this fork at every length; the red point is your water level. The peaks are the resonances.",

  "rt.name": "Resonance tube",
  "rt.on": "closed by water",
  "rt.question": "Where does the tube boom?",
  "rt.lead":
    "The fork sends sound down the tube and the water sends it back. At some lengths the two add up and the whole column of air rings.",
  "rt.watch": "% of its loudest",
  "rt.part.tube": "Glass tube, 1 m long, 2.0 cm inside radius",
  "rt.part.reservoir": "Reservoir and rubber tubing",
  "rt.part.fork": "Tuning fork and rubber pad",
  "rt.part.rule": "Metre rule, zero at the mouth",
  "rt.part.thermometer": "Thermometer",
  "rt.part.stand": "Retort stand",
  "rt.air": "Air above the water, L",
  "rt.fork": "Note of the fork, f",
  "rt.fork.set": "The school set of forks",
  "rt.temperature": "Room temperature, θ",
  "rt.strike": "Strike the fork",
  "rt.unit.cm": "cm",
  "rt.unit.cmName": "centimetres",
  "rt.unit.c": "°C",
  "rt.unit.cName": "degrees Celsius",
  "rt.unit.hz": "Hz",
  "rt.unit.hzName": "hertz",
  "rt.fork.note": "Its wavelength in this air: λ = v/f = {lambda} m",
  "rt.layer.wave": "The standing wave in the air",
  "rt.layer.air": "The air, moving",
  "rt.layer.nodes": "Nodes and antinodes",
  "rt.layer.end": "The end correction, e",
  "rt.layer.labels": "Labels on the parts",
  "rt.tool.meter": "Sound meter",
  "rt.tool.meter.does": "Drag it down the tube to find where the air is squeezed most.",
  "rt.tool.ruler": "Ruler",
  "rt.tool.ruler.does": "Drag either end to measure between two places.",
  "rt.tool.waves": "Two waves",
  "rt.tool.waves.does": "Shows the sound going down and coming back up, and what they add up to.",
  "rt.in.title": "Inside the tube, magnified",
  "rt.in.squeezed": "squeezed",
  "rt.in.stretched": "stretched",
  "rt.in.down": "Going down",
  "rt.in.up": "Coming back",
  "rt.in.sum": "Both together",
  "rt.in.downShort": "Down",
  "rt.in.upShort": "Back",
  "rt.in.sumShort": "Sum",
  "rt.in.here": "squeeze, here",
  "rt.in.meter": "Sound meter, depth down the tube",
  "rt.in.meterValue": "{d} centimetres down: {q}% of the biggest squeeze",
  "rt.in.top": "Ruler, first end",
  "rt.in.bottom": "Ruler, second end",
  "rt.in.endValue": "{d} centimetres down; the ruler reads {gap} centimetres",
  "rt.read.speed": "Speed of sound, v = √(γRT/M)",
  "rt.read.lambda": "Wavelength, λ = v/f",
  "rt.read.end": "End correction, e = 0.6r",
  "rt.read.l1": "First resonance, L₁ = λ/4 − e",
  "rt.read.l2": "Second resonance, L₂ = 3λ/4 − e",
  "rt.read.none": "Below the tube",
  "rt.read.loudness": "Loudness, from resonance",
  "rt.read.match": "The fork and the tube",
  "rt.read.first": "In resonance: the first, L₁",
  "rt.read.second": "In resonance: the second, L₂",
  "rt.read.nth": "In resonance: number {n}",
  "rt.read.off": "Not in resonance",
  "rt.time.note":
    "At real time the air moves too fast to see; slow time down, then strike the fork.",
  "rt.graph.name": "Loudness",
  "rt.graph.title": "Loudness against the air above the water",
  "rt.graph.caption": "Peaks at {peaks} cm. Two peaks are λ/2 = {half} cm apart.",
  "rt.graph.captionOne": "One peak in the tube, at {peaks} cm.",
  "rt.graph.x": "Air above the water, L / cm",
  "rt.graph.y": "Loudness",
  "rt.graph.label":
    "Loudness against the air column's length L for the {f} hertz fork, peaking at {peaks} centimetres; the current point is at L = {x} centimetres, loudness {y}",
  "rt.try.first": "Find the first boom. Move the water until the tube is at its loudest.",
  "rt.try.first.why":
    "The tube booms with {l} cm of air: the sound comes back from the water just in time to add to the next push of the fork.",
  "rt.try.second": "Find the second boom, further down the tube.",
  "rt.try.second.why":
    "The second boom needs {l2} cm of air: a little more than three times the first, {l1} cm, because the moving air reaches {e} cm past the mouth.",
  "rt.try.gap":
    "Pick up the ruler. Measure from the first boom, {a} cm down, to the second, {b} cm down.",
  "rt.try.gap.none": "Choose a fork of 300 Hz or more, so that two booms fit in the tube.",
  "rt.try.gap.why":
    "Your ruler reads {gap} cm. That is half a wavelength, so sound goes 2 × {gap} cm × {f} Hz = {v} m/s.",
  "rt.try.warm":
    "Find a resonance, then warm the room by 10 °C or more. Where is the same resonance now?",
  "rt.try.warm.why":
    "Sound is faster in warmer air ({v0} m/s, now {v1} m/s), so each wavelength is longer and the resonances move down the tube: L₁ from {a} cm to {b} cm.",
  "rt.walk.lead":
    "The formula L₁ = λ/4 − e takes sound in the tube to run at its open-air speed. Narrow the tube and find where that stops being true.",
  "rt.walk.label": "How wide the tube is, d",
  "rt.walk.formula": "The formula, L₁ = λ/4 − e",
  "rt.walk.full": "The full model, with the wall slowing sound",
  "rt.walk.step": "one 1 mm step of the water level",
  "rt.walk.steps": "steps of the water",
  "rt.walk.wall": "Air drags on the tube's wall",
  "rt.walk.wall.words": "Sound slows {percent}%, so L₁ moves {mm} mm",
  "rt.walk.cross": "Sound crosses the tube",
  "rt.walk.cross.words": "Only above {khz} kHz in a tube this wide; the fork is {f} Hz",
  "rt.walk.try":
    "Change the tube's width in Where the model breaks. How narrow before the wall slows sound enough to move L₁ by a millimetre?",
  "rt.walk.try.why":
    "The edge is at {x}. In a narrower tube the thin layer of air the glass holds back is a big enough share to slow the sound: the wavelength is shorter, and so is L₁.",
  "rt.why":
    "The fork sends sound down the tube. It reflects off the water and meets itself. When the column fits an odd number of quarter wavelengths, with the water a node and an antinode just above the mouth, the reflected wave keeps adding to the fork's: the air column resonates and the sound swells. The antinode sits about 0.6r above the mouth: that is the end correction.",
  "rt.figure.label":
    "Resonance tube, air column {l} cm. Drag up or down to move the water, or use the arrow keys: up raises the water, 1 mm a press, 1 cm with Shift. Space or Enter strikes the fork.",
  "rt.figure.value": "L = {l} cm",
  "rt.figure.hint": "Drag to move the water · click to strike",
  "rt.readout.resonance": "L {l} cm · resonance, n = {n}",
  "rt.readout.fork": "L {l} cm · fork {f} Hz · {db} dB",
  "rt.said.struck": "The {f} Hz fork is struck over the tube, with L = {l} cm.",
  "rt.said.loud": "The tube booms: resonance at L = {l} cm.",
} as const;

addMessages(words);
