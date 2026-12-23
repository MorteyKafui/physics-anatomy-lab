// The vibrating string: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.vibrating-string.apparatus.title": "The sonometer",
  "sim.tour.vibrating-string.apparatus.text":
    "A steel wire over two bridges on a hollow box. Drag the movable bridge to change the length between them, or click the box to strike the fork and press it on the lid. The arrow keys move the bridge 1 mm at a time.",
  "sim.tour.vibrating-string.change.title": "Load, length, wire and fork",
  "sim.tour.vibrating-string.change.text":
    "More load stretches the wire harder and raises its note; so does a shorter length or a thinner wire. Strike the fork, or pluck the wire, to hear it.",
  "sim.tour.vibrating-string.see.title": "See the standing wave",
  "sim.tour.vibrating-string.see.text":
    "Show the standing wave, enlarged, with its nodes (N) and antinodes (A). Two waves, under the stage, shows the two running each way that make it.",
  "sim.tour.vibrating-string.time.title": "Slow time down",
  "sim.tour.vibrating-string.time.text":
    "At real time the wire is a blur, as in a lab. Choose 100× or 1000× slower, then strike the fork and watch the standing wave form and fade.",
  "sim.tour.vibrating-string.graph.title": "The note against the length",
  "sim.tour.vibrating-string.graph.text":
    "The line is the wire's lowest note at every length, for this wire and load; the red point is your set-up. Plot it against 1/l and the curve turns into a straight line.",

  "vs.name": "Vibrating string",
  "vs.on": "on a sonometer",
  "vs.question": "What sets a string's note?",
  "vs.lead":
    "Pull the wire tighter and its waves run faster, so it shakes more often. Make it shorter and they have less far to go.",
  "vs.watch": "Hz, the wire's note",
  "vs.part.box": "Sounding box",
  "vs.part.fixed": "Fixed bridge",
  "vs.part.mover": "Movable bridge",
  "vs.part.wire": "Steel wire",
  "vs.part.pulley": "Pulley",
  "vs.part.hanger": "Hanger and slotted masses",
  "vs.part.rider": "Paper rider",
  "vs.part.fork": "Tuning fork and rubber pad",
  "vs.part.scale": "Metre scale",
  "vs.load": "Load on the hanger, M",
  "vs.length": "Length between the bridges, l",
  "vs.wire": "Wire",
  "vs.wire.note": "Steel, {swg} SWG: μ = {mu} g/m",
  "vs.fork": "Note of the fork, f",
  "vs.fork.set": "The school set of forks",
  "vs.strike": "Strike the fork",
  "vs.pluck": "Pluck the wire",
  "vs.unit.kg": "kg",
  "vs.unit.kgName": "kilograms",
  "vs.unit.cm": "cm",
  "vs.unit.cmName": "centimetres",
  "vs.unit.hz": "Hz",
  "vs.unit.hzName": "hertz",
  "vs.layer.enlarged": "The standing wave, enlarged",
  "vs.layer.nodes": "Nodes and antinodes",
  "vs.layer.travelling": "Two waves",
  "vs.layer.travelling.does":
    "Shows the wave running each way along the wire. The two add up to the one you see.",
  "vs.layer.labels": "Labels on the parts",
  "vs.read.tension": "Tension, T = Mg, less 0.5% at the pulley",
  "vs.read.speed": "Wave speed, v = √(T/μ)",
  "vs.read.f1": "Lowest note, f₁ = v/2l",
  "vs.read.lambda": "Wavelength, λ = 2l",
  "vs.read.match": "The fork and the wire",
  "vs.read.resonance": "In resonance: the rider jumps",
  "vs.read.resonanceNode": "In resonance in {n} loops: the rider sits on a node",
  "vs.read.resonanceN": "In resonance in {n} loops: the rider jumps",
  "vs.read.off": "Not in resonance",
  "vs.time.note":
    "At real time the wire blurs, as it does in a lab; slow it down to see the standing wave.",
  "vs.graph.name": "Against 1/l",
  "vs.note.name": "Against length",
  "vs.note.title": "The wire's note against its length",
  "vs.note.x": "Length between the bridges, l / cm",
  "vs.note.y": "Note, f₁ / Hz",
  "vs.note.caption": "Half the length, twice the note.",
  "vs.note.label":
    "A curve falling as one over the length: the wire's lowest note against the length between the bridges, for this wire and load; the current point is at l = {x} centimetres, f = {y} hertz",
  "vs.graph.title": "f₁ against 1/l, for this wire and load",
  "vs.graph.caption": "Slope = v/2 = {slope} m/s. Add load and the line turns steeper.",
  "vs.graph.x": "1/l / m⁻¹",
  "vs.graph.y": "f / Hz",
  "vs.graph.label":
    "A straight line through the origin: f against 1 over l, slope {slope} metres per second; the current point is at 1 over l = {x} per metre, f = {y} hertz",
  "vs.try.match":
    "Make the wire sound the same note as the 256 Hz fork. Change its length, or its load.",
  "vs.try.match.why":
    "The wire sounds {f} Hz, with {l} cm between the bridges and {m} kg on the hanger. Strike the 256 Hz fork now and the paper rider jumps: each shake of the fork lands in step with the wire.",
  "vs.try.half": "Now halve the length. What happens to the note?",
  "vs.try.half.why":
    "The note went from {f0} Hz to {f} Hz: half the length, twice the note. The wave has half as far to go, so it is back twice as often.",
  "vs.try.load": "Make the load four times as big. What happens to the note?",
  "vs.try.load.why":
    "The note went up {ratio} times, not four: v = √(T/μ), so four times the tension doubles the speed, and f₁ with it.",
  "vs.try.loops":
    "Put 1 kg on the hanger and choose the 256 Hz fork. Find the length where it makes the wire shake in two loops.",
  "vs.try.loops.why":
    "At l = {l} cm the fork matches the second harmonic: two loops, twice the length of one. The rider sits on the node in the middle, so it stays on.",
  "vs.walk.lead":
    "The formula f₁ = v/2l takes the tension as fixed. Swing the wire harder and find where that stops being true.",
  "vs.walk.label": "How far the wire swings, a",
  "vs.walk.formula": "The formula, f₁ = v/2l",
  "vs.walk.full": "The full model, with the wire stretching",
  "vs.walk.step": "one 1 mm step of the bridge, {f} Hz",
  "vs.walk.steps": "steps of the bridge",
  "vs.walk.stretch": "The wire stretches as it swings",
  "vs.walk.stretch.words": "Tension rises by up to {n} N, so the note rises {f} Hz",
  "vs.walk.stiff": "The wire resists bending",
  "vs.walk.stiff.words": "Its stiffness raises the note {f} Hz",
  "vs.walk.damp": "The swing dies away",
  "vs.walk.damp.words": "Damping lowers the note {f} Hz",
  "vs.walk.try":
    "Swing the wire harder in Where the model breaks. How big a swing before the formula is out by a whole step of the bridge?",
  "vs.walk.try.why":
    "The edge is at {x}. Past it, swinging stretches the wire enough to matter: the extra tension sharpens the note.",
  "vs.why":
    "A wave runs along the wire, reflects at each bridge and meets itself. Only waves that fit a whole number of half-wavelengths between the bridges survive: that standing wave is the note you hear. A tighter or lighter wire carries waves faster, so the note goes up.",
  "vs.figure.label":
    "Sonometer, {l} cm between the bridges. Drag the movable bridge, or use the arrow keys: 1 mm a press, 1 cm with Shift. Space or Enter strikes the fork.",
  "vs.figure.hint": "Drag the bridge · click to strike",
  "vs.readout.resonance": "l {l} cm · resonance, n = {n}",
  "vs.readout.fork": "l {l} cm · fork {f} Hz",
  "vs.said.thrown": "The rider is thrown off: resonance at l = {l} cm with the {f} Hz fork.",
  "vs.said.struck":
    "The {f} Hz fork is struck and pressed on the box, with l = {l} cm. Watch the rider.",
  "vs.said.plucked": "Wire plucked: f₁ = {f} Hz.",
} as const;

addMessages(words);
