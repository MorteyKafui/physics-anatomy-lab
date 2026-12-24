// The resonance tube: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.resonance-tube.apparatus.title": "The resonance tube",
  "sim.tour.resonance-tube.apparatus.text":
    "A glass tube, closed at the bottom by water. Drag up or down to raise or lower the reservoir, and the water in the tube with it. Click to strike the fork over the mouth. Beside it is the same air, magnified, with a sound meter and a ruler to pick up.",
  "sim.tour.resonance-tube.change.title": "Length, bottom, fork and room",
  "sim.tour.resonance-tube.change.text":
    "Change the length of the air column, open the bottom of the tube, or change the fork and the room's temperature. Strike the fork and listen: at a resonance the tube booms. What happens works it out with your numbers.",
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
  "rt.air.closed": "Raise the reservoir and the water rises with it",
  "rt.air.open": "Three lengths of glass slide in one another: {lo} to {hi} cm",
  "rt.bottom": "Bottom of the tube",
  "rt.bottom.water": "Closed by water",
  "rt.bottom.open": "Open",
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
  "rt.layer.apart": "The sound's first three trips down, apart",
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
  "rt.in.first": "First time down",
  "rt.in.second": "Second time",
  "rt.in.third": "Third time",
  "rt.in.firstShort": "1st",
  "rt.in.secondShort": "2nd",
  "rt.in.thirdShort": "3rd",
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
  "rt.read.l1Open": "First resonance, L₁ = λ/2 − 2e",
  "rt.read.l2Open": "Second resonance, L₂ = λ − 2e",
  "rt.read.none": "Not in this tube",
  "rt.read.loudness": "Loudness, from resonance",
  "rt.read.match": "The fork and the tube",
  "rt.read.first": "In resonance: the first, L₁",
  "rt.read.second": "In resonance: the second, L₂",
  "rt.read.nth": "In resonance: number {n}",
  "rt.read.off": "Not in resonance",
  "rt.time.note":
    "At real time the air moves too fast to see; slow time down, then strike the fork.",
  "rt.graph.name": "Loudness",
  "rt.graph.title": "Loudness against the length of the air",
  "rt.graph.caption": "Peaks at {peaks} cm. Two peaks are λ/2 = {half} cm apart.",
  "rt.graph.captionOne": "One peak in the tube, at {peaks} cm.",
  "rt.graph.x": "Length of the air, L / cm",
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
  "rt.try.open": "Open the bottom of the tube, and find its first boom.",
  "rt.try.open.why":
    "It booms at {l} cm, about twice the {closed} cm it needed with water. Open at both ends, the air swings most at each end, so half a wavelength fits in place of a quarter.",

  "rt.case": "Go to a boom",
  "rt.case.1": "The first",
  "rt.case.2": "The second",
  "rt.case.3": "The third",
  "rt.case.none": "How many of them fit in the tube with this fork: {n}",
  "rt.happens.boom": "The tube booms",
  "rt.happens.between": "Between two booms",
  "rt.happens.closed.why":
    "Water cannot be pushed, so the air by it stays still, and the sound comes back turned over: a push down comes back as a push up. With a quarter wavelength each way, that makes every echo set off in step with the next push of the fork.",
  "rt.happens.open.why":
    "At an open end the air is free, so it swings most there. Sound still comes back, because the room takes up the squeeze at once, but it is not turned over. So it takes half a wavelength each way for the echoes to be in step.",
  "rt.formula.wave":
    "The wavelength: how far the sound goes in one swing of the fork. Its speed is set by how warm the air is.",
  "rt.formula.closed":
    "The length for boom number n: an odd number of quarter wavelengths, less the little the air swings past the mouth",
  "rt.formula.open":
    "The length for boom number n: a whole number of half wavelengths, less the little the air swings past each end",
  "rt.row.share": "The swinging air, in wavelengths",
  "rt.row.late": "Each echo sets off",
  "rt.row.step": "in step",
  "rt.row.behind": "{deg}° late",
  "rt.row.ahead": "{deg}° early",
  "rt.row.builds": "The echoes add up to",
  "rt.row.times": "{n} times the first",
  "rt.row.grow": "they help",
  "rt.row.cancel": "they cancel",

  "rt.puzzle": "Find the note of an unmarked fork",
  "rt.puzzle.ask":
    "The number has worn off this fork. Use the tube to find how many times a second it swings.",
  "rt.puzzle.label": "Note of the fork, f",
  "rt.puzzle.hint.booms":
    "Lengthen the column from the top. Note the length at the first boom, and again at the second, where the loudness is at its most.",
  "rt.puzzle.hint.half":
    "Two booms next to each other are half a wavelength apart. Double the difference for the wavelength, λ, and change it to metres.",
  "rt.puzzle.hint.all":
    "Sound goes at about 348 m/s in air at 28 °C. The note is f = 348 ÷ λ, with λ in metres.",
  "rt.puzzle.why":
    "Its booms are at {a} cm and {b} cm, so λ is 2 × {gap} cm, and {v} m/s ÷ λ gives its note.",
  "rt.said.unmarked": "The unmarked fork is struck over the tube, with L = {l} cm.",
  "rt.figure.labelOpen":
    "Resonance tube open at both ends, air column {l} cm. Drag up or down to slide the glass, or use the arrow keys: down makes it longer, 1 mm a press, 1 cm with Shift. Space or Enter strikes the fork.",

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
  "rt.figure.hint": "Drag to change the length · click to strike",
  "rt.readout.resonance": "L {l} cm · resonance, n = {n}",
  "rt.readout.fork": "L {l} cm · fork {f} Hz · {db} dB",
  "rt.said.struck": "The {f} Hz fork is struck over the tube, with L = {l} cm.",
  "rt.said.loud": "The tube booms: resonance at L = {l} cm.",
} as const;

addMessages(words);
