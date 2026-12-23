// Planets and orbits: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.planets-and-orbits.apparatus.title": "A star and its planet",
  "sim.tour.planets-and-orbits.apparatus.text":
    "No bench can hold a planet, so this is the real thing: a star, and a planet that starts by moving straight across. Drag up or down to change how fast, and press Enter to let it go. Distances are to scale, but the star and planet are drawn far bigger than they are.",
  "sim.tour.planets-and-orbits.change.title": "Speed, distance and star",
  "sim.tour.planets-and-orbits.change.text":
    "Change how fast the planet starts, how far out it is, and how heavy its star is. The drawing makes room for the path, so watch the rings to see how far things are.",
  "sim.tour.planets-and-orbits.see.title": "See the pull and the areas",
  "sim.tour.planets-and-orbits.see.text":
    "Arrows show the planet's speed and the star's pull. Each shaded slice took the planet the same time. You can also show the whole path, and a letter on each part.",
  "sim.tour.planets-and-orbits.time.title": "Years go by in seconds",
  "sim.tour.planets-and-orbits.time.text":
    "Choose how much time passes each second: a year, three months or one month. Pause it, or step it on by a week.",
  "sim.tour.planets-and-orbits.graph.title": "The graph draws the year",
  "sim.tour.planets-and-orbits.graph.text":
    "The lines are drawn as the planet goes: its distance, its speed, or its energy. Record this keeps a path behind the next. The last graph is Kepler's law.",

  "or.name": "Planets and orbits",
  "or.on": "round a star",
  "or.question": "Why doesn't a planet fall into its star?",
  "or.lead":
    "It does fall, all the time. But it is also moving sideways so fast that it keeps missing. Too slow and it swings in close; too fast and it gets away.",
  "or.watch": "years once round",
  "or.watch.never": "it never comes back",
  "or.release": "Let it go",
  "or.hold": "Take it back",
  "or.said.release": "Let go. Only the star's gravity acts on it now.",
  "or.said.gone": "It has left for good: the star's pull can no longer turn it back.",
  "or.said.far":
    "It has gone past {au} AU, the edge of the drawing. It would be back after {years} years.",
  "or.part.star": "Star",
  "or.part.planet": "Planet, as heavy as the Earth",
  "or.part.path": "Its path, and the areas it sweeps",
  "or.speed": "Speed at the start, v",
  "or.distance": "Distance at the start, r",
  "or.distance.note": "1 AU is the Earth's distance from the Sun",
  "or.star": "Mass of the star, M",
  "or.unit.kms": "km/s",
  "or.unit.kmsName": "kilometres per second",
  "or.unit.au": "AU",
  "or.unit.auName": "astronomical units",
  "or.unit.suns": "Suns",
  "or.unit.years": "years",
  "or.unit.days": "days",
  "or.rate.year": "1 year/s",
  "or.rate.season": "3 months/s",
  "or.rate.month": "1 month/s",
  "or.time.axis": "Time (years)",
  "or.layer.areas": "Equal areas, swept in equal times",
  "or.layer.arrows": "Its speed and the star's pull",
  "or.layer.path": "The whole path",
  "or.layer.labels": "Labels on the parts",
  "or.track.distance": "Distance",
  "or.track.distance.title": "How far it is from the star",
  "or.track.distance.y": "Distance (AU)",
  "or.track.distance.label": "Distance against time, between {near} and {far} AU",
  "or.track.speed": "Speed",
  "or.track.speed.title": "How fast it moves",
  "or.track.speed.y": "Speed (km/s)",
  "or.track.speed.label": "Speed against time. It is fastest nearest the star, {v} km/s",
  "or.track.energy": "Energy",
  "or.track.energy.title": "Its energy, for each kilogram",
  "or.track.energy.y": "Energy (MJ/kg)",
  "or.track.moving": "Moving",
  "or.track.stored": "Stored",
  "or.track.total": "Together",
  "or.track.energy.label":
    "Energy against time. Moving and stored trade places, and together they stay at {e} MJ for each kilogram",
  "or.read.kind": "Its path",
  "or.read.circle": "A circle",
  "or.read.ellipse": "An ellipse",
  "or.read.away": "Open: it never comes back",
  "or.read.year": "Once round, T",
  "or.read.half": "Half the longest way across, a",
  "or.read.nearest": "Nearest to the star",
  "or.read.furthest": "Furthest from the star",
  "or.read.e": "How stretched it is, e",
  "or.read.circleSpeed": "Speed for a circle here, √(GM/r)",
  "or.read.escape": "Speed to get away, √(2GM/r)",
  "or.read.never": "it never comes back",
  "or.graph.name": "Kepler's law",
  "or.graph.title": "Year squared against size cubed",
  "or.graph.x": "a³ (AU³)",
  "or.graph.y": "T² (years²)",
  "or.graph.caption": "Every path round this star lies on one straight line",
  "or.graph.label": "Kepler's third law. At a cubed of {x} AU³, T squared is {y} years²",
  "or.graph.none": "Kepler's third law. This planet never comes back, so it has no point here",
  "or.try.circle": "Find the speed that keeps the planet at the same distance all the way round.",
  "or.try.circle.why":
    "At {v} km/s the star's pull bends its path just enough to keep it on a circle, once round in {years} years. The Earth does exactly this.",
  "or.try.away": "Send it off so fast that it never comes back.",
  "or.try.away.why":
    "From here anything over {v} km/s gets away. That is √2 times the {circle} km/s of a circle, wherever you start.",
  "or.try.further":
    "Make a circle again. Then make another at least twice as far from the same star. How long is a year there?",
  "or.try.further.why":
    "From {a} to {b} AU the year grew from {from} to {to} years. The trip is longer and the planet is slower too, so the year grows faster than the distance: T² goes as a³.",
  "or.try.heavier":
    "Now a star at least twice as heavy. Find the circle again at the same distance.",
  "or.try.heavier.why":
    "It had to go faster, {w} km/s instead of {v}, because the pull is stronger. So its year fell from {from} to {to} years.",
  "or.walk.lead":
    "T² = 4π²a³/GM takes the star to stand still. In truth the planet pulls the star as well, and both go round.",
  "or.walk.label": "How heavy the planet is",
  "or.walk.unit": "Jupiters",
  "or.walk.unitName": "times the mass of Jupiter",
  "or.walk.formula": "Once round, by Kepler's law",
  "or.walk.full": "Once round, really",
  "or.walk.step": "one day",
  "or.walk.steps": "days",
  "or.walk.pair": "The star is pulled round too",
  "or.walk.pair.words":
    "Both masses pull, so M should be M + m. That makes the year {days} days shorter.",
  "or.walk.einstein": "Einstein's gravity turns the path",
  "or.walk.einstein.words":
    "The path itself turns a little each time, which costs {s} seconds in a whole turn. It was first seen in Mercury.",
  "or.walk.try":
    "Open Where the model breaks, and make the planet heavier until its year is out by a day.",
  "or.walk.try.why":
    "The edge is {edge}. Nothing in our Solar System is past it, but astronomers find planets by the way they swing their stars.",
  "or.why":
    "Gravity pulls the planet towards the star with GMm/r². If it moves across at √(GM/r), that pull is exactly what a circle needs. A little slower and it falls closer, speeds up and swings back out: an ellipse, with the star to one side. The line from star to planet sweeps equal areas in equal times, so it hurries when near and dawdles when far. Every path round one star obeys T² = 4π²a³/GM. At √2 times the circle's speed it has just enough energy to leave.",
  "or.figure.label":
    "Planets and orbits. Up and down arrows change how fast the planet starts. Enter lets it go or takes it back.",
  "or.figure.value": "Starts at {v} kilometres per second",
  "or.figure.hint":
    "Drag up or down to change its speed. Star and planet are drawn much bigger than they are.",
  "or.figure.scale": "Distances to scale; star and planet drawn much bigger",
  "or.readout": "v = {v} km/s, T = {years} years",
  "or.readout.away": "v = {v} km/s, it never comes back",
} as const;

addMessages(words);
