/**
 * English (en-GB) messages for Simulations (ADR 0049): the shared simulation screen
 * (design/mockups/Simulation.dc.html), its tour, and each simulation's own words. Registered by
 * importing "@pa/i18n/simulations" in the simulations area only. Copy follows AGENTS.md rule 6:
 * plain, active, sentence case, British spelling.
 */
export const enGBSimulations = {
  // ---------- the screen, shared by every simulation ----------
  "sim.loading": "Setting up the apparatus",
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
  "sim.unit.mm": "mm",
  "sim.unit.mmName": "millimetres",

  // ---------- where the model breaks (ModelBreaks.dc.html) ----------
  "sim.walk.title": "Where the model breaks",
  "sim.walk.less": "Smaller by {step} {unit}",
  "sim.walk.more": "Larger by {step} {unit}",
  "sim.walk.gap": "The gap between them",
  "sim.walk.gapNote": "{percent}% · {n} {steps}",
  "sim.walk.holds": "Holds",
  "sim.walk.holdsAll": "Holds all the way, with this set-up",
  "sim.walk.breaksAll": "Breaks all the way, with this set-up",
  "sim.walk.breaksPast": "Breaks past {x}",
  "sim.walk.breaksBelow": "Breaks below {x}",
  "sim.walk.holdsHere": "The formula holds here.",
  "sim.walk.holdsWhy": "The gap is smaller than {step}, so no reading could tell the two apart.",
  "sim.walk.breaksHere": "The formula breaks here.",
  "sim.walk.breaksWhy": "The gap is {n} times {step}: a careful reading would catch it.",
  "sim.walk.graph":
    "The size of the gap between the formula and the full model, against: {label}. The shaded band is the smallest step you can see; the point is at {x}, a gap of {gap}.",
  "sim.walk.graphY": "size of the gap / {unit}",
  "sim.walk.band": "In the shaded band, no reading can tell",
  "sim.walk.new": "New at this size",
  "sim.walk.newNone": "Nothing yet: at this size the formula is all you need.",
  "sim.walk.safe": "Still safe to ignore",
  "sim.walk.safeNone": "Nothing: everything the full model knows about matters here.",
  "sim.walk.note":
    "Something matters once it moves the answer by at least {step}. The slider starts from the set-up on the bench; the bench itself does not change.",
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

  "sim.tour.resonance-tube.apparatus.title": "The resonance tube",
  "sim.tour.resonance-tube.apparatus.text":
    "A glass tube, closed at the bottom by water. Drag up or down to raise or lower the reservoir, and the water in the tube with it. Click to strike the fork over the mouth. The arrow keys move the water 1 mm at a time.",
  "sim.tour.resonance-tube.change.title": "Water, fork and room",
  "sim.tour.resonance-tube.change.text":
    "Change the length of the air column, the fork, or the room's temperature. Strike the fork and listen: at a resonance the tube booms.",
  "sim.tour.resonance-tube.see.title": "See the air move",
  "sim.tour.resonance-tube.see.text":
    "Switch on the standing wave in the air column, the air itself, its nodes (N) and antinodes (A), and the end correction above the mouth.",
  "sim.tour.resonance-tube.time.title": "Slow time down",
  "sim.tour.resonance-tube.time.text":
    "The air moves hundreds of times a second. Choose 1/1000, strike the fork and watch it move up and down the tube.",
  "sim.tour.resonance-tube.graph.title": "Loudness against length",
  "sim.tour.resonance-tube.graph.text":
    "The line is how loudly the tube answers this fork at every length; the red point is your water level. The peaks are the resonances.",

  "sim.tour.helmholtz-resonator.apparatus.title": "The singing flask",
  "sim.tour.helmholtz-resonator.apparatus.text":
    "A round-bottom flask with a loudspeaker over its mouth, driven by a signal generator. Drag across the bench to tune the generator. The left and right arrow keys tune it, and up and down pour water in or out.",
  "sim.tour.helmholtz-resonator.change.title": "Water, generator and room",
  "sim.tour.helmholtz-resonator.change.text":
    "Pour water in, tune the generator, or warm the room. Play the note and listen: at resonance the flask sings loudly and the meter's needle swings up.",
  "sim.tour.helmholtz-resonator.see.title": "See the air spring",
  "sim.tour.helmholtz-resonator.see.text":
    "Switch on the plug of air bouncing in the neck, and the bulb's air squeezed (warm) and stretched (cool) beneath it.",
  "sim.tour.helmholtz-resonator.time.title": "Slow time down",
  "sim.tour.helmholtz-resonator.time.text":
    "The air bounces hundreds of times a second. Choose 1/1000 to watch the plug and the speaker's cone move.",
  "sim.tour.helmholtz-resonator.graph.title": "The note against the air",
  "sim.tour.helmholtz-resonator.graph.text":
    "The curve is the flask's own note for every volume of air left in the bulb; the red point is your flask. Less air, a stiffer spring, a higher note.",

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

  // ---------- the resonance tube ----------
  "rt.name": "Resonance tube",
  "rt.on": "closed by water",
  "rt.part.tube": "Glass tube, 1 m long, 2.0 cm inside radius",
  "rt.part.reservoir": "Reservoir and rubber tubing",
  "rt.part.fork": "Tuning fork and rubber pad",
  "rt.part.rule": "Metre rule, zero at the mouth",
  "rt.part.thermometer": "Thermometer",
  "rt.part.stand": "Retort stand",
  "rt.air": "Air column, L (mouth to water)",
  "rt.fork": "Tuning fork",
  "rt.temperature": "Room temperature, θ",
  "rt.strike": "Strike the fork",
  "rt.unit.cm": "cm",
  "rt.unit.cmName": "centimetres",
  "rt.unit.c": "°C",
  "rt.unit.cName": "degrees Celsius",
  "rt.unit.hz": "Hz",
  "rt.fork.note": "Its wavelength in this air: λ = v/f = {lambda} m",
  "rt.layer.wave": "The standing wave in the air",
  "rt.layer.air": "The air, moving",
  "rt.layer.nodes": "Nodes and antinodes",
  "rt.layer.end": "The end correction, e",
  "rt.layer.labels": "Labels on the parts",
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
  "rt.graph.title": "Loudness against L, for this fork",
  "rt.graph.caption": "Peaks at {peaks} cm. Two peaks are λ/2 = {half} cm apart.",
  "rt.graph.captionOne": "One peak in the tube, at {peaks} cm.",
  "rt.graph.x": "L / cm",
  "rt.graph.y": "loudness",
  "rt.graph.label":
    "Loudness against the air column's length L for the {f} hertz fork, peaking at {peaks} centimetres; the current point is at L = {x} centimetres, loudness {y}",
  "rt.try.first":
    "Choose the 256 Hz fork and find its first resonance. Is it twice as far down as the 512 Hz fork's?",
  "rt.try.first.why":
    "L₁ = {low} cm for 256 Hz and {high} cm for 512 Hz: not quite twice, because L₁ + e, not L₁, is a quarter of a wavelength, and e = {e} cm.",
  "rt.try.second": "Now find the second resonance for a fork. Is it three times the first?",
  "rt.try.second.why":
    "L₂ = {l2} cm, not 3 × L₁ = {three} cm, because e = {e} cm counts in each. L₂ − L₁ = λ/2 has no e in it: v = 2f(L₂ − L₁) = {v} m/s.",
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

  // ---------- the singing flask (a Helmholtz resonator) ----------
  "hz.name": "Singing flask",
  "hz.on": "a Helmholtz resonator",
  "hz.part.flask": "Round-bottom flask, 500 ml",
  "hz.part.water": "Water and the air above it",
  "hz.part.cork": "Cork ring",
  "hz.part.stand": "Retort stand, clamp and boss arm",
  "hz.part.speaker": "Loudspeaker",
  "hz.part.generator": "Signal generator",
  "hz.part.cylinder": "Measuring cylinder",
  "hz.part.meter": "Sound-level meter",
  "hz.water": "Water in the flask",
  "hz.frequency": "Signal generator, f",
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
  "hz.graph.title": "f₀ against the air in the bulb",
  "hz.graph.caption":
    "f₀ ∝ 1/√V: a quarter of the air doubles the note. The generator is at {f} Hz.",
  "hz.graph.x": "V / cm³",
  "hz.graph.y": "f₀ / Hz",
  "hz.graph.label":
    "A curve falling as one over the square root of V: the flask's note against the air in the bulb; the current point is at V = {v} cubic centimetres, f₀ = {f} hertz",
  "hz.try.sing": "Tune the generator until the flask sings. Watch the meter's needle.",
  "hz.try.sing.why":
    "At f₀ the plug of air bounces in step with the speaker: each push lands just as the air spring sends it back, so the motion builds up about {q} times.",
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
  "hz.readout.off": "f {f} Hz · f₀ {f0} Hz · {db} dB",
  "hz.said.play": "The generator plays {f} Hz. The flask sings at {f0} Hz.",
  "hz.said.loud": "The flask sings loudly: {f} Hz is its note.",
  "hz.said.tuned": "Tuned to the flask's note, {f} Hz.",
} as const;
