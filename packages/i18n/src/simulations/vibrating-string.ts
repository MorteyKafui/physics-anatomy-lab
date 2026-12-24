// The vibrating string: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.vibrating-string.apparatus.title": "The sonometer",
  "sim.tour.vibrating-string.apparatus.text":
    "A steel wire over two bridges on a hollow box. Drag the movable bridge to change the length between them, or click the box to strike the fork and press it on the lid. The arrow keys move the bridge 1 mm at a time.",
  "sim.tour.vibrating-string.change.title": "Load, length, wire and fork",
  "sim.tour.vibrating-string.change.text":
    "More load stretches the wire harder and raises its note; so does a shorter length or a thinner wire. Strike the fork, or pluck the wire, to hear it. Or let a vibrator shake the box at any note you choose.",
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
  "vs.shaker": "What shakes the box",
  "vs.shaker.fork": "Tuning fork",
  "vs.shaker.vibrator": "Vibrator",
  "vs.pluckAt": "Where you pluck, along the wire",
  "vs.pluckAt.note": "{cm} cm from the fixed bridge; 50% is the middle",
  "vs.unit.percent": "percent",
  "vs.case": "How many loops",
  "vs.case.1": "One loop",
  "vs.case.2": "Two loops",
  "vs.case.3": "Three loops",
  "vs.case.4": "Four loops",
  "vs.case.5": "Five loops",
  "vs.case.note":
    "This wire is too short for more loops at this load, so masses come off until they fit.",
  "vs.formula.tension":
    "The pull in the wire: the load, times gravity, less half a percent lost to friction at the pulley.",
  "vs.formula.speed":
    "How fast a wave runs along it. A tighter wire is faster; a heavier one, with more mass in each metre, is slower.",
  "vs.formula.note":
    "The note that fits n loops between the bridges. n = 1 is the lowest, and the one you hear most.",
  "vs.row.fork": "The fork's note",
  "vs.row.vibrator": "The vibrator's note",
  "vs.row.lowest": "The wire in one loop",
  "vs.row.harmonic": "The wire in {n} loops",
  "vs.row.rings": "rings now",
  "vs.row.loop": "Length of one loop",
  "vs.happens.still": "The vibrator is off",
  "vs.happens.still.why":
    "Nothing shakes the box, so the wire is still. These are the notes it would answer.",
  "vs.happens.off": "Not in step",
  "vs.happens.off.why":
    "Each shake arrives at the wrong moment, so one undoes the last and the wire hardly moves.",
  "vs.happens.one": "One loop",
  "vs.happens.one.why":
    "Each shake arrives just as the wire is ready for it, so the swing builds up. The whole wire moves together, most in the middle.",
  "vs.happens.even": "{n} loops",
  "vs.happens.even.why":
    "Neighbouring loops swing opposite ways, with a still point, a node, between them. One node is in the middle, so the paper rider sits still there.",
  "vs.happens.odd": "{n} loops",
  "vs.happens.odd.why":
    "Neighbouring loops swing opposite ways, with a still point, a node, between them. The middle of the wire is in the middle of a loop, so the rider is thrown.",
  "vs.mixture.name": "In a pluck",
  "vs.mixture.title": "What a pluck there is made of",
  "vs.mixture.x": "Harmonic, n",
  "vs.mixture.y": "Swing beside the first",
  "vs.mixture.caption": "One line for each harmonic: all of them sound at once",
  "vs.mixture.label":
    "The harmonics in a wire plucked {at}% along. The first five swing {shares} as far as the first",
  "vs.puzzle.load": "Find an unmarked load from its note",
  "vs.puzzle.load.ask":
    "The masses are hidden in a can. Use the wire's note to work out how heavy the load is, in kilograms.",
  "vs.puzzle.load.hint.rider":
    "Strike the fork and move the bridge until the rider jumps. Now the wire's note is the fork's. Or pluck the wire, and its note is said.",
  "vs.puzzle.load.hint.speed":
    "The wave's speed is v = 2 × l × f, with l in metres. Then the tension is T = μ × v². The wire's μ is under Wire: divide it by 1000 to have kg/m.",
  "vs.puzzle.load.hint.all": "M = T ÷ 9.81, with T = μ × (2 × l × f)².",
  "vs.puzzle.load.why":
    "At {l} cm the wire sounds {f} Hz, so v = 2lf = {v} m/s. Then T = μv² = {T} N, with μ = {mu} g/m, and M = T ÷ {g} is {m} kg.",
  "vs.puzzle.end": "Pluck near the end: what changes?",
  "vs.puzzle.end.ask":
    "You pluck the wire in the middle, then close to a bridge. How does the sound change?",
  "vs.puzzle.end.higher": "Its note goes up",
  "vs.puzzle.end.brighter": "The same note, but brighter",
  "vs.puzzle.end.same": "Nothing changes",
  "vs.puzzle.end.why":
    "The note is set by the length, the tension and the wire, so it stays. But a pluck near the end has far more of the higher harmonics in it, which sound sharp and bright. Pluck it now, and look at In a pluck.",
  "vs.vb.on": "with a vibrator",
  "vs.vb.question": "Which notes will a string answer?",
  "vs.vb.lead":
    "Shake a wire at any note and it hardly moves, except at a few. At those the waves going each way fit exactly, and it swings in loops.",
  "vs.vb.hertz": "Note of the vibrator, f",
  "vs.vb.switch": "Vibrator on or off",
  "vs.vb.watch": "loops",
  "vs.vb.watch.one": "loop",
  "vs.vb.watch.none": "no loops: the wire hardly moves",
  "vs.vb.part.fork": "Vibrator and its signal generator",
  "vs.vb.read.match": "The vibrator and the wire",
  "vs.vb.said.on": "The vibrator is on, at {f} Hz.",
  "vs.vb.said.off": "The vibrator is off, and the wire comes to rest.",
  "vs.vb.said.thrown": "The rider is thrown off: the wire is in step with {f} Hz.",
  "vs.vb.said.struck": "The vibrator shakes the box at {f} Hz.",
  "vs.vb.response.name": "How it answers",
  "vs.vb.response.title": "How far the wire swings at each note",
  "vs.vb.response.x": "Note of the vibrator, f / Hz",
  "vs.vb.response.y": "Swing",
  "vs.vb.response.caption": "Sharp peaks, evenly spaced: one for each number of loops",
  "vs.vb.response.label":
    "How far the wire swings against the vibrator's note, with evenly spaced peaks. At {f} Hz it swings {share}% of the most it can",
  "vs.vb.try.one": "Turn the vibrator's note up until the wire swings in one big loop.",
  "vs.vb.try.one.why":
    "At {f} Hz each shake lands just as the wire swings back, so the swing grows. This is its lowest note, the one it sounds when plucked.",
  "vs.vb.try.three": "Keep turning it up. Go past two loops, and find three.",
  "vs.vb.try.three.why":
    "{f} Hz is three times {f1} Hz. Two loops came at twice. A string answers only whole-number multiples of its lowest note: its harmonics.",
  "vs.vb.try.six": "How far can you go? Find six loops or more.",
  "vs.vb.try.six.why":
    "{n} loops at {f} Hz, each {cm} cm long. However many there are, they always fit exactly between the bridges.",
  "vs.vb.why":
    "The vibrator sends a wave along the wire at every shake. It reflects at each bridge and meets the ones behind it. At most notes they arrive out of step and cancel. Only when a whole number of loops fits between the bridges does each new wave add to the last, and the wire swings widely. Those notes are f₁, 2f₁, 3f₁ and so on, with f₁ = v/2l. The still points between loops are nodes.",
  "vs.vb.figure.label":
    "Sonometer with a vibrator, {l} cm between the bridges. Drag the movable bridge, or use the arrow keys: 1 mm a press, 1 cm with Shift. Space or Enter switches the vibrator.",
  "vs.vb.figure.hint": "Drag the bridge · click to switch the vibrator",
  "vs.vb.readout.off": "l {l} cm · vibrator off",
  "vs.vb.readout.resonance": "{f} Hz · {n} loops",
  "vs.vb.readout.fork": "l {l} cm · vibrator {f} Hz",
} as const;

addMessages(words);
