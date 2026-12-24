// Mass on a spring: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.mass-on-a-spring.apparatus.title": "The spring and its load",
  "sim.tour.mass-on-a-spring.apparatus.text":
    "Slotted masses hang from a steel spring on a stand. Drag them down and let go to set them bouncing, or use the arrow keys and Enter. The red pointer reads the rule.",
  "sim.tour.mass-on-a-spring.change.title": "Springs, load, pull and place",
  "sim.tour.mass-on-a-spring.change.text":
    "Hang one spring or two, add masses, pull further, take the stand to the Moon or Mars, or slow the bounce with a magnet. Any change takes hold of the load again. What happens works it all out with your numbers.",
  "sim.tour.mass-on-a-spring.see.title": "See what the eye cannot",
  "sim.tour.mass-on-a-spring.see.text":
    "Show the load's two forces, its velocity and its acceleration as arrows that change as it bounces, how far the spring has stretched, and a letter on each part.",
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
  "ms.part.brake": "Aluminium strip, with a small magnet on the hanger",
  "ms.load": "Load on the spring, m",
  "ms.load.note": "A 50 g hanger, with slotted masses of 50 g",
  "ms.load.most": "At most {g} g here, or it would touch the foot of the stand",
  "ms.spring": "Which spring",
  "ms.spring.15": "Soft",
  "ms.spring.25": "Medium",
  "ms.spring.40": "Stiff",
  "ms.spring.note": "Stiffness of each, k = {k} N/m",
  "ms.pull": "Pulled down by, A",
  "ms.place": "Where the stand is",
  "ms.place.earth": "Earth",
  "ms.place.moon": "Moon",
  "ms.place.mars": "Mars",
  "ms.place.note": "Gravity g = {g} m/s²",
  "ms.brake": "What slows it",
  "ms.brake.none": "Air",
  "ms.brake.far": "Magnet, far",
  "ms.brake.near": "Magnet, near",
  "ms.brake.air": "Only the air and the spring itself, and they are slow about it",
  "ms.brake.note":
    "A magnet on the hanger moves along a strip of aluminium. That makes currents in the metal, and they hold it back.",
  "ms.unit.g": "g",
  "ms.unit.gName": "grams",
  "ms.unit.cm": "cm",
  "ms.unit.cmName": "centimetres",
  "ms.unit.s": "s",
  "ms.unit.g2": "m/s²",
  "ms.unit.g2Name": "metres per second squared",
  "ms.layer.rest": "Where it hangs still",
  "ms.layer.stretch": "How far it has stretched, x",
  "ms.layer.forces": "The two forces, F and mg",
  "ms.layer.velocity": "Its velocity, v",
  "ms.layer.acceleration": "Its acceleration, a",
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
  "ms.track.spring": "Spring",
  "ms.track.height": "Height",
  "ms.track.heat": "Heat",
  "ms.track.total": "Together",
  "ms.track.energy.label":
    "Energy against time. It passes between moving, the stretched spring and height, and what is lost becomes heat. {e} mJ of it is the bounce",
  "ms.read.joint": "Stiffness of the springs together, K",
  "ms.read.period": "One bounce, T",
  "ms.read.frequency": "Bounces a second, f = 1/T",
  "ms.read.light": "By the formula, 2π√(m/K)",
  "ms.read.stretch": "Stretch at rest",
  "ms.read.weight": "Weight of the load, mg",
  "ms.read.fastest": "Fastest speed",
  "ms.read.energy": "Energy of the bounce, ½KA²",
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
  "ms.try.second": "Hang a second spring so that the same load bounces faster.",
  "ms.try.second.why":
    "Side by side, each spring carries half. Together they are twice as stiff, {k} N/m in place of {j}, and a bounce goes from {from} s to {to} s. End to end they would be half as stiff, and slower.",

  "ms.case": "How the springs hang",
  "ms.case.one": "One spring",
  "ms.case.series": "Two, end to end",
  "ms.case.parallel": "Two, side by side",
  "ms.case.one.title": "One spring",
  "ms.case.series.title": "Two springs end to end, in series",
  "ms.case.parallel.title": "Two springs side by side, in parallel",
  "ms.case.one.why":
    "The spring pulls harder the further it is stretched. So the load hangs still where the pull equals its weight, and is always pulled back to there.",
  "ms.case.series.why":
    "Each spring carries the whole load, so each stretches as far as it would alone. Together they stretch twice as far for the same load: half as stiff, and slower to bounce.",
  "ms.case.parallel.why":
    "The springs share the load, so each stretches half as far. The same load needs only half the stretch: twice as stiff together, and quicker to bounce.",
  "ms.formula.series":
    "End to end, the stretches add up. Two springs alike are half as stiff together.",
  "ms.formula.parallel": "Side by side, the pulls add up. Two springs alike are twice as stiff.",
  "ms.formula.hangs":
    "How far the load stretches it: the load's weight, divided by how stiff the springs are together",
  "ms.formula.period":
    "How long one bounce takes: longer for a heavier load, shorter for stiffer springs. How far you pull is not in it.",
  "ms.formula.energy":
    "The energy your pull gives the bounce. Pull twice as far and it has four times as much.",
  "ms.row.share": "Each spring holds up",
  "ms.row.share.all": "all of the load",
  "ms.row.share.half": "half of the load",
  "ms.row.stretch": "Stretch, with the spring's own weight too",
  "ms.row.period": "One bounce, with the spring's own mass too",
  "ms.row.half": "Time to bounce half as high",

  "ms.puzzle.can": "Weigh an unmarked can",
  "ms.puzzle.can.ask":
    "A can hangs in place of the slotted masses. There is no balance here. Use the spring to find its mass.",
  "ms.puzzle.can.label": "Mass of the can, m",
  "ms.puzzle.can.hint.time":
    "Let it go and time ten bounces with the stopwatch, or read them off the graph. Divide by ten for one bounce, T.",
  "ms.puzzle.can.hint.formula":
    "T = 2π√(m ÷ k) turned round is m = k × T² ÷ 39.5. The stiffness k is under Which spring.",
  "ms.puzzle.can.hint.all":
    "Work out k × T² ÷ 39.5 in kilograms, times 1000 for grams. Then take off 7 g, because the spring moves too.",
  "ms.puzzle.can.why":
    "One bounce takes {period} s, so {k} × {period}² ÷ 39.5 gives {all} g. About 7 g of that is the spring's own share.",
  "ms.puzzle.world": "Find gravity on an unnamed world",
  "ms.puzzle.world.ask":
    "The stand has been taken somewhere else. How strong is gravity there? The time of a bounce will not tell you, but something else will.",
  "ms.puzzle.world.label": "Gravity there, g",
  "ms.puzzle.world.hint.stretch":
    "Gravity shows in how far the load stretches the spring. Under Show on the apparatus, turn on How far it has stretched, and read both lines on the rule.",
  "ms.puzzle.world.hint.formula":
    "Hanging still, k × x = m × g, so g = k × x ÷ m, with x in metres and m in kilograms. A heavier load stretches it further, which is easier to read.",
  "ms.puzzle.world.hint.all":
    "Hang the heaviest load, read the stretch x where it hangs still, and work out g = k × x ÷ m. Add 0.01 kg to m, for half of the spring's own mass.",
  "ms.puzzle.world.why":
    "This is {place}. There {m} g stretches the spring {cm} cm where it hangs still, and the time of a bounce is the same as at home.",
  "ms.world.moon": "the Moon",
  "ms.world.mercury": "Mercury",
  "ms.world.venus": "Venus",
  "ms.world.neptune": "Neptune",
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
    "The edge is {edge}. A good experiment uses a light spring, or plots T² against m so that the spring's share only moves the line.",
  "ms.why":
    "At rest the spring's pull equals the load's weight. Move the load a distance x from there and the spring pulls it back with a force kx, whatever it weighs. So its acceleration is −(k/m)x, which makes it bounce with T = 2π√(m/k): the same time for a small pull or a large one, on the Earth or the Moon. The spring here has a mass of {g} g and moves too, so a bounce takes a little longer than the formula says.",
  "ms.figure.label":
    "Mass on a spring. Down and up arrows pull the load further or less. Enter lets it go or takes hold of it.",
  "ms.figure.value": "Pulled down {cm} centimetres",
  "ms.figure.hint": "Drag the masses down and let go",
  "ms.readout": "m = {m} g, T = {period} s",
} as const;

addMessages(words);
