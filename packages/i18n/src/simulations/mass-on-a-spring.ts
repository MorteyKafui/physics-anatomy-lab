// Mass on a spring: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.mass-on-a-spring.apparatus.title": "The spring and its load",
  "sim.tour.mass-on-a-spring.apparatus.text":
    "Slotted masses hang from a steel spring on a stand. Drag them down and let go to set them bouncing, or use the arrow keys and Enter. The red pointer reads the rule.",
  "sim.tour.mass-on-a-spring.change.title": "Load, spring, pull and place",
  "sim.tour.mass-on-a-spring.change.text":
    "Add masses, choose a softer or stiffer spring, pull it further, or take the stand to the Moon or Mars. Any change takes hold of the load again.",
  "sim.tour.mass-on-a-spring.see.title": "See the forces",
  "sim.tour.mass-on-a-spring.see.text":
    "Show the load's weight and the spring's pull as arrows that change as it bounces, the height where it would hang still, and a letter on each part.",
  "sim.tour.mass-on-a-spring.time.title": "Pause, step and slow down",
  "sim.tour.mass-on-a-spring.time.text":
    "Pause the bounce, step it on by two hundredths of a second, or run it 4 or 10 times slower.",
  "sim.tour.mass-on-a-spring.graph.title": "The graph draws the bounce",
  "sim.tour.mass-on-a-spring.graph.text":
    "The line is drawn as the load moves: where it is, how fast it goes, or its energy. Record this keeps a run behind the next one, to compare. The last two graphs are about the load, not time.",

  "ms.name": "Mass on a spring",
  "ms.on": "on a retort stand",
  "ms.question": "What sets how fast it bounces?",
  "ms.lead":
    "Pulled down, the spring pulls back harder than the load weighs. It overshoots, and gravity brings it back. A heavier load is slower to turn round; a stiffer spring is quicker.",
  "ms.watch": "s for one bounce",
  "ms.release": "Let go",
  "ms.hold": "Hold it again",
  "ms.said.release": "Let go. The graph draws the bounce as it happens.",
  "ms.part.spring": "Steel spring, 20 g",
  "ms.part.hanger": "Hanger and slotted masses, 50 g each, with a pointer",
  "ms.part.rule": "Rule in centimetres, zero at the top",
  "ms.part.stand": "Retort stand and arm",
  "ms.load": "Load on the spring, m",
  "ms.spring": "Spring",
  "ms.spring.15": "Soft",
  "ms.spring.25": "Medium",
  "ms.spring.40": "Stiff",
  "ms.spring.note": "Stiffness k = {k} N/m",
  "ms.pull": "Pulled down by, A",
  "ms.place": "Where the stand is",
  "ms.place.earth": "Earth",
  "ms.place.moon": "Moon",
  "ms.place.mars": "Mars",
  "ms.place.note": "Gravity g = {g} m/s²",
  "ms.unit.g": "g",
  "ms.unit.gName": "grams",
  "ms.unit.cm": "cm",
  "ms.unit.cmName": "centimetres",
  "ms.unit.s": "s",
  "ms.layer.rest": "Where it hangs still",
  "ms.layer.forces": "The two forces",
  "ms.layer.labels": "Labels on the parts",
  "ms.track.place": "Position",
  "ms.track.place.title": "Where the load is",
  "ms.track.place.y": "Above rest (cm)",
  "ms.track.place.label":
    "Position against time. Let go {cm} cm below rest, the load goes up and down once every {period} s",
  "ms.track.speed": "Speed",
  "ms.track.speed.title": "How fast it moves",
  "ms.track.speed.y": "Speed upward (cm/s)",
  "ms.track.speed.label":
    "Speed against time. It is fastest, {v} cm/s, as it passes where it would hang still",
  "ms.track.energy": "Energy",
  "ms.track.energy.title": "Where the energy is",
  "ms.track.energy.y": "Energy (mJ)",
  "ms.track.moving": "Moving",
  "ms.track.stored": "Stored",
  "ms.track.total": "Together",
  "ms.track.energy.label":
    "Energy against time. {e} mJ passes to and fro between moving and stored, and the air slowly takes it",
  "ms.read.period": "One bounce, T",
  "ms.read.frequency": "Bounces a second, f = 1/T",
  "ms.read.light": "By the formula, 2π√(m/k)",
  "ms.read.stretch": "Stretch at rest",
  "ms.read.weight": "Weight of the load, mg",
  "ms.read.fastest": "Fastest speed",
  "ms.read.energy": "Energy of the bounce, ½kA²",
  "ms.graph.name": "T² and load",
  "ms.graph.title": "One bounce, squared, against the load",
  "ms.graph.x": "Load, m (g)",
  "ms.graph.y": "T² (s²)",
  "ms.graph.caption": "A straight line; it misses zero because the spring has a mass too",
  "ms.graph.label": "T squared against load. At {x} g it is {y} s²",
  "ms.hang.name": "Stretch and load",
  "ms.hang.title": "How far the spring stretches at rest",
  "ms.hang.y": "Stretch (cm)",
  "ms.hang.caption": "Hooke's law: equal loads add equal stretch",
  "ms.hang.label": "Stretch against load. At {x} g the spring stretches {y} cm",
  "ms.try.slower": "Make each bounce last about twice as long by changing only the load.",
  "ms.try.slower.why":
    "From {a} g to {b} g, one bounce went from {from} s to {to} s. Twice the time takes about four times the load, because T goes as the square root of m.",
  "ms.try.pull": "Pull it down at least twice as far. Does a bounce take longer?",
  "ms.try.pull.why":
    "No: still {period} s. It has further to go, but the spring pulls harder, so it goes faster by just as much.",
  "ms.try.away": "Take the stand to the Moon. Does it bounce more slowly there?",
  "ms.try.away.why":
    "No: still {period} s. The load hangs {cm} cm higher, because it weighs less, but the spring and the mass have not changed. A pendulum would slow down.",
  "ms.try.match": "Use a different spring and a different load, but keep the time of a bounce.",
  "ms.try.match.why":
    "{a} g on {j} N/m and {b} g on {k} N/m both take about {period} s. Only m ÷ k matters.",
  "ms.walk.lead":
    "2π√(m/k) takes the spring to weigh nothing. A real spring has to move itself as well as the load.",
  "ms.walk.label": "How heavy the spring is",
  "ms.walk.formula": "One bounce, 2π√(m/k)",
  "ms.walk.full": "How long it really takes",
  "ms.walk.step": "one 0.01 s step of a stopwatch",
  "ms.walk.steps": "steps of the stopwatch",
  "ms.walk.mass": "The spring has to move itself",
  "ms.walk.mass.words":
    "It counts as if a third of the spring were on the hanger. That adds {ms} ms to a bounce.",
  "ms.walk.coils": "The coils do not all move alike",
  "ms.walk.coils.words":
    "The coils bend the third-of-its-mass rule a little when the spring is heavy. That adds {ms} ms.",
  "ms.walk.air": "The air slows it",
  "ms.walk.air.words": "Air makes each bounce smaller, but hardly longer: {ms} ms.",
  "ms.walk.try":
    "Open Where the model breaks, and make the spring heavier until a stopwatch would notice.",
  "ms.walk.try.why":
    "The edge is {edge}. A good practical uses a light spring, or plots T² against m so that the spring's share only moves the line.",
  "ms.why":
    "At rest the spring's pull equals the load's weight. Move the load a distance x from there and the spring pulls it back with a force kx, whatever it weighs. So its acceleration is −(k/m)x, which makes it bounce with T = 2π√(m/k): the same time for a small pull or a large one, on the Earth or the Moon. The spring here has a mass of {g} g and moves too, so a bounce takes a little longer than the formula says.",
  "ms.figure.label":
    "Mass on a spring. Down and up arrows pull the load further or less. Enter lets it go or takes hold of it.",
  "ms.figure.value": "Pulled down {cm} centimetres",
  "ms.figure.hint": "Drag the masses down and let go",
  "ms.readout": "m = {m} g, T = {period} s",
} as const;

addMessages(words);
