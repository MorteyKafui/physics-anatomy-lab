/**
 * English (en-GB) messages for Simulations (ADR 0049): the shared simulation screen
 * (design/mockups/Simulation.dc.html), its tour, and each simulation's own words. Registered by
 * importing "@pa/i18n/simulations" in the simulations area only. Copy follows AGENTS.md rule 6:
 * plain, active, sentence case, British spelling.
 */
export const enGBSimulations = {
  // ---------- the screen, shared by every simulation ----------
  "sim.back": "Simulations",
  "sim.sound.on": "Sound on",
  "sim.sound.off": "Sound off",
  "sim.sound.label": "Sound",
  "sim.snapshot": "Snapshot",
  "sim.snapshot.saved": "Snapshot saved: {name}",
  "sim.reset": "Reset",
  "sim.reset.done": "Back to the starting set-up.",
  "sim.share": "Share link",
  "sim.share.copied": "Link copied. Whoever opens it sees this set-up.",
  "sim.share.manual": "Copy this link to share the set-up:",
  "sim.help": "Help",
  "sim.help.tour": "Take the tour",
  "sim.help.keys": "Keyboard keys",
  "sim.help.keysText":
    "Tab moves between controls. On a slider, the arrow keys move by the small step and Shift with an arrow by the large one. On the apparatus, the arrow keys move the part you can drag, and Space or Enter starts it.",
  "sim.help.close": "Close",
  "sim.figure": "The apparatus",
  "sim.legend": "Parts",
  "sim.legend.hint": "Choose a part to pick it out in the drawing.",
  "sim.time": "Time",
  "sim.time.pause": "Pause",
  "sim.time.play": "Play",
  "sim.time.speed": "Speed",
  "sim.time.real": "Real time",
  "sim.time.hundredth": "1/100",
  "sim.time.thousandth": "1/1000",
  "sim.time.still":
    "Your device asks for reduced motion, so the apparatus is drawn still. Each change redraws it.",
  "sim.graph": "Graph",
  "sim.panel": "Controls",
  "sim.panel.change": "Change",
  "sim.panel.see": "See",
  "sim.panel.readings": "Readings, from the model",
  "sim.panel.readingsShort": "Readings",
  "sim.panel.try": "Try this",
  "sim.panel.why": "Why it happens",
  "sim.panel.whyShort": "Why",
  "sim.panel.tabs": "Panel",
  "sim.less": "Less by {step} {unit}",
  "sim.more": "More by {step} {unit}",
  "sim.typed": "{label}, in {unit}",
  "sim.try.note": "Each one checks itself when you get there, and says why. Nothing is marked.",
  "sim.try.found": "You found it.",
  "sim.try.open": "Not yet",
  "sim.related": "Do it for real: {name}",
  "sim.small.title": "A bigger screen shows more",
  "sim.small.text":
    "Everything works on a phone, but on a tablet or a computer you see the apparatus, the graph and the controls together.",
  "sim.small.dismiss": "Got it",

  // ---------- the tour of the screen ----------
  "sim.tour.label": "Tour of the simulation screen",
  "sim.tour.stop": "Stop {n} of {count}",
  "sim.tour.skip": "Skip the tour",
  "sim.tour.back": "Back",
  "sim.tour.next": "Next",
  "sim.tour.finish": "Finish",
  "sim.tour.offer": "New here? Take a short tour of this screen.",
  "sim.tour.start": "Take the tour",
  "sim.tour.notNow": "Not now",
  "sim.tour.done": "The tour is in Help whenever you want it.",
  "sim.tour.apparatus.title": "This is the apparatus",
  "sim.tour.apparatus.text":
    "Real apparatus, drawn part by part. Drag the parts that move, and click it to make it sound. Every number it shows comes from the physics model.",
  "sim.tour.change.title": "Change one thing",
  "sim.tour.change.text":
    "Slide, type a value, or use the − and + buttons. The apparatus, the readings and the graph answer at once.",
  "sim.tour.see.title": "See the hidden physics",
  "sim.tour.see.text":
    "Layers draw what your eyes can't see in a real lab, on top of the apparatus. Turn them on and off.",
  "sim.tour.time.title": "Slow it down",
  "sim.tour.time.text":
    "Some things happen too fast to see. Pause, or slow time to a hundredth or a thousandth.",
  "sim.tour.graph.title": "Watch the graph",
  "sim.tour.graph.text": "The graph follows every change. The red point is where you are now.",
  "sim.tour.help.title": "Help",
  "sim.tour.help.text": "This tour again, and the keyboard keys. Help works offline.",
  "sim.tour.vibrating-string.apparatus.title": "The sonometer",
  "sim.tour.vibrating-string.apparatus.text":
    "A steel wire over two bridges on a hollow box. Drag the movable bridge to change the length between them, or click the box to strike the fork and press it on the lid. The arrow keys move the bridge 1 mm at a time.",
  "sim.tour.vibrating-string.change.title": "Load, length, wire and fork",
  "sim.tour.vibrating-string.change.text":
    "More load stretches the wire harder and raises its note; so does a shorter length or a thinner wire. Strike the fork, or pluck the wire, to hear it.",
  "sim.tour.vibrating-string.see.title": "See the standing wave",
  "sim.tour.vibrating-string.see.text":
    "Switch on the standing wave, enlarged, with its nodes (N) and antinodes (A), or the two waves running each way that make it.",
  "sim.tour.vibrating-string.time.title": "Slow time down",
  "sim.tour.vibrating-string.time.text":
    "At real time the wire is a blur, as in a lab. Choose 1/100 or 1/1000, then strike the fork and watch the standing wave form and fade.",
  "sim.tour.vibrating-string.graph.title": "The note against 1/l",
  "sim.tour.vibrating-string.graph.text":
    "The line is the wire's lowest note at every length, for this wire and load; the red point is your set-up. When the point's note matches the fork, the wire resonates and the rider is thrown off.",

  // ---------- the Simulations page (Simulations.dc.html) ----------
  "page.title": "Simulations",
  "page.lede":
    "Change one thing and watch the physics answer. Real apparatus, real sound, and the hidden physics drawn on top. No steps and no marks: play for as long as you like.",
  "page.filter": "Filter by topic",
  "page.all": "All",
  "page.topic.waves": "Waves and sound",
  "page.change": "You change:",
  "page.open": "Open the simulation",
  "page.next": "Coming next",
  "page.nextNote": "Its model and apparatus are ready; the simulation is being built.",
  "page.explore.title": "Simulations: explore",
  "page.explore.text":
    "Move anything, as far as it goes. Turn on layers to see what your eyes can't: the standing wave on a wire, the air moving in a tube. Hear every change. Nothing is marked.",
  "page.perform.title": "Practicals: perform",
  "page.perform.text":
    "Build the apparatus, take readings, then tabulate, plot and report the way the WASSCE marks it, with a coach at every step.",
  "page.perform.link": "See the practicals",
  "page.card.vibrating-string.text":
    "Pull a wire tighter and its note rises. Find out by how much, and see the standing wave that makes the sound.",
  "page.card.vibrating-string.change": "the load, the length, the wire, the tuning fork",
  "page.card.vibrating-string.figure":
    "The Anatomy figure of a sonometer: a hollow sounding box with two sound holes and a metre scale, a hitch pin, fixed and wedge bridges, the steel wire with a paper rider, a pulley with a hanger of slotted masses, and a tuning fork",
  "page.card.resonance-tube.text":
    "Lower the water under a ringing fork until the tube booms. Watch the air inside move, and measure the speed of sound.",
  "page.card.resonance-tube.change": "the water level, the tuning fork, the room temperature",
  "page.card.resonance-tube.figure":
    "The Anatomy figure of a resonance tube: a 1 m glass tube clamped to a retort stand beside a metre rule, a reservoir on a ring joined by rubber tubing, a tuning fork over the mouth and a thermometer",
  "page.card.helmholtz-resonator.text":
    "Blow across a bottle and it hums. Add water and the note climbs. See the plug of air bouncing on the spring of air below it.",
  "page.card.helmholtz-resonator.change":
    "the water in the flask, the signal generator's frequency",
  "page.card.helmholtz-resonator.figure":
    "The Anatomy figure of a Helmholtz resonator: a round-bottom flask with water on a cork ring, held at the neck by a clamp, a loudspeaker above the mouth, a sound-level meter, a signal generator and a measuring cylinder",

  // ---------- the vibrating string ----------
  "vs.name": "Vibrating string",
  "vs.on": "on a sonometer",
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
  "vs.load.short": "Load",
  "vs.length": "Length between the bridges, l",
  "vs.length.short": "Length",
  "vs.wire": "Wire",
  "vs.wire.note": "Steel, {swg} SWG: μ = {mu} g/m",
  "vs.fork": "Tuning fork",
  "vs.strike": "Strike the fork",
  "vs.pluck": "Pluck the wire",
  "vs.unit.kg": "kg",
  "vs.unit.kgName": "kilograms",
  "vs.unit.cm": "cm",
  "vs.unit.cmName": "centimetres",
  "vs.unit.hz": "Hz",
  "vs.layer.enlarged": "The standing wave, enlarged",
  "vs.layer.nodes": "Nodes and antinodes",
  "vs.layer.travelling": "Waves running each way",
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
  "vs.graph.title": "f₁ against 1/l, for this wire and load",
  "vs.graph.caption": "Slope = v/2 = {slope} m/s. Add load and the line turns steeper.",
  "vs.graph.x": "1/l / m⁻¹",
  "vs.graph.y": "f / Hz",
  "vs.graph.label":
    "A straight line through the origin: f against 1 over l, slope {slope} metres per second; the current point is at 1 over l = {x} per metre, f = {y} hertz",
  "vs.try.fork": "Choose the 512 Hz fork. Where must the bridge go now? Predict, then slide it.",
  "vs.try.fork.why":
    "At l = {l} cm the wire's lowest note is 512 Hz. f₁ = v/2l, so twice the frequency needs half the length.",
  "vs.try.load": "Make the load four times as big. What happens to the note?",
  "vs.try.load.why":
    "The note went up {ratio} times, not four: v = √(T/μ), so four times the tension doubles the speed, and f₁ with it.",
  "vs.try.loops": "Find the length where the 256 Hz fork makes the wire vibrate in two loops.",
  "vs.try.loops.why":
    "At l = {l} cm the fork matches the second harmonic: two loops, twice the length of one. The rider sits on the node in the middle, so it stays on.",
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
