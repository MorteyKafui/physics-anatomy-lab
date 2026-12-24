// Planets and orbits: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.planets-and-orbits.apparatus.title": "A star and its planet",
  "sim.tour.planets-and-orbits.apparatus.text":
    "No bench can hold a planet, so this is the real thing: a star, and a planet that starts by moving straight across. Drag up or down to change how fast, and press Enter to let it go. Distances are to scale, but the star and planet are drawn far bigger than they are.",
  "sim.tour.planets-and-orbits.change.title": "Speed, distance and star",
  "sim.tour.planets-and-orbits.change.text":
    "Change how fast the planet starts, how far out it is, and how heavy its star is. Or choose a satellite round the Earth instead. The drawing makes room for the path, so watch the rings to see how far things are.",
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
    "It has gone past {edge} AU, the edge of the drawing. It would be back after {time} years.",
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
  "or.track.distance.label": "Distance against time, between {near} and {far}",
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
  "or.readout": "v = {v} km/s, T = {time} years",
  "or.readout.away": "v = {v} km/s, it never comes back",
  "or.round": "What goes round what",
  "or.round.star": "A planet round a star",
  "or.round.earth": "A satellite round the Earth",
  "or.unit.short": "000 km",
  "or.unit.times": "× 1000 km",
  "or.unit.thousand": "thousand km",
  "or.unit.hours": "hours",
  "or.unit.minutes": "minutes",
  "or.rate.hours": "4 hours/s",
  "or.rate.hour": "1 hour/s",
  "or.rate.minutes": "10 min/s",
  "or.watch.in": "years until it falls in",
  "or.watch.straight": "km/s, straight on",
  "or.gravity": "Turn gravity off",
  "or.gravity.off": "Gravity is off",
  "or.said.off": "Gravity is off. Nothing pulls it now, so watch which way it goes.",
  "or.said.straight": "It went straight on, at the speed it had when gravity stopped.",
  "or.said.in": "It has fallen into the star, at {v} km/s.",
  "or.layer.marks": "Nearest, furthest, and the two foci",
  "or.mark.nearest": "nearest",
  "or.mark.furthest": "furthest",
  "or.mark.focus": "empty focus",
  "or.track.distance.once": "Distance against time, until it has left or fallen in",
  "or.read.in": "It falls into the star",
  "or.read.straight": "A straight line: gravity is off",
  "or.read.still": "A circle, over the same place",
  "or.readout.in": "v = {v} km/s, it falls in",
  "or.readout.straight": "v = {v} km/s, gravity off",
  "or.case": "Paths, and three real planets",
  "or.case.sat": "Real satellites, and paths",
  "or.case.circle": "A circle",
  "or.case.ellipse": "An ellipse",
  "or.case.leaving": "Just gets away",
  "or.case.in": "Falls in",
  "or.case.venus": "Venus",
  "or.case.earth": "The Earth",
  "or.case.mars": "Mars",
  "or.case.station": "The Space Station",
  "or.case.gps": "A GPS satellite",
  "or.case.still": "Stays over one place",
  "or.case.lands": "Hits the ground",
  "or.body.star": "star",
  "or.body.earth": "middle of the Earth",
  "or.formula.pull.star":
    "The star's pull on the planet: G, a fixed number, times both masses, shared out over the distance squared. Twice as far away, the pull is a quarter.",
  "or.formula.pull.earth":
    "The Earth's pull on a satellite of 1000 kg: G, a fixed number, times both masses, shared out over the distance squared. Twice as far away, the pull is a quarter.",
  "or.formula.circle":
    "The speed at which that pull bends its path into a circle from here. The mass of what goes round is not in it.",
  "or.formula.escape": "The least speed that gets away from here: √2 times the speed for a circle.",
  "or.formula.turn.star":
    "The time once round. Here a is half the longest way across the path; the seconds in a year turn it into years.",
  "or.formula.turn.earth":
    "The time once round. Here a is half the longest way across the path; 3600 seconds make an hour.",
  "or.formula.straight":
    "With no pull, neither its speed nor its direction changes: how far it goes is speed times time.",
  "or.row.nearest": "Nearest to the {body}",
  "or.row.furthest": "Furthest from the {body}",
  "or.row.axes": "Half the long way and half the short way across, a and b",
  "or.row.empty": "From the {body} to the empty focus",
  "or.row.height": "Lowest height above the ground",
  "or.row.day": "Times round while the Earth turns once",
  "or.row.speed": "Its speed",
  "or.row.meets": "Falls for, and arrives at",
  "or.row.same": "never changes",
  "or.row.tooSlow": "too slow",
  "or.row.hour": "Goes in an hour",
  "or.row.year": "Goes in a year",
  "or.happens.venus": "Venus, starting from its nearest point",
  "or.happens.earth": "The Earth, starting from its nearest point",
  "or.happens.mars": "Mars, starting from its nearest point",
  "or.happens.circle": "A circle",
  "or.happens.ellipse": "An ellipse",
  "or.happens.level": "A circle, always at the same height",
  "or.happens.swings": "An ellipse, nearer and further",
  "or.happens.still": "It stays over the same place",
  "or.happens.away.star": "It gets away from the star",
  "or.happens.away.earth": "It gets away from the Earth",
  "or.happens.in.star": "It falls into the star",
  "or.happens.in.earth": "It hits the ground",
  "or.happens.straight": "Gravity is off: a straight line",
  "or.happens.circle.why.star":
    "The pull is always at right angles to the way it moves, so it turns the planet and never speeds it up or slows it down.",
  "or.happens.circle.why.earth":
    "The satellite is falling all the time. It also moves sideways so fast that the ground curves away beneath it just as quickly.",
  "or.happens.ellipse.why.star":
    "The star is at one focus of the ellipse, and nothing at all is at the other. Coming nearer, the planet falls and speeds up; going out, it climbs and slows down.",
  "or.happens.ellipse.why.earth":
    "The middle of the Earth is at one focus of the ellipse, and nothing at all is at the other. Coming nearer, the satellite falls and speeds up; going out, it climbs and slows down.",
  "or.happens.still.why.earth":
    "It goes round once while the Earth turns once, above the equator and the same way round. So from the ground it hangs still in the sky, which is why a television dish never has to move.",
  "or.happens.away.why.star":
    "It has more energy of moving than it needs to climb out of the star's pull. The pull still slows it, but gets weaker faster than it does.",
  "or.happens.away.why.earth":
    "It has more energy of moving than it needs to climb out of the Earth's pull. A spacecraft to another planet must leave like this.",
  "or.happens.in.why.star":
    "It hardly moves sideways, so it does not miss. The nearer it falls, the harder it is pulled, and the faster it goes.",
  "or.happens.in.why.earth":
    "Its path is an ellipse still, but the ground is in the way. A thrown ball does the same thing on a small scale. Air is left out here; it would heat and slow a real one.",
  "or.happens.straight.why.star":
    "The planet does not fly outwards from the star. It goes on the way it was already moving, along the edge of its old path. It was the star's pull that kept bending it round.",
  "or.happens.straight.why.earth":
    "The satellite does not fly outwards from the Earth. It goes on the way it was already moving, along the edge of its old path. It was the Earth's pull that kept bending it round.",
  "or.try.gravity": "Let the planet go, and turn gravity off while it moves. Which way does it go?",
  "or.try.gravity.why":
    "Straight on, at the {v} km/s it had, and not outwards. Only the star's pull was bending its path. So that is why it doesn't fall in: it is always falling, and always moving on.",
  "or.puzzle.star": "Weigh a star from its planet's year",
  "or.puzzle.star.ask":
    "The star is grey because nobody has told you its mass. Let its planet go, and use the graph to work out how many Suns it weighs.",
  "or.puzzle.star.label": "The star's mass, M",
  "or.puzzle.star.hint.year":
    "Let it go and pause it when the distance is back to where it started. The time gone by is the planet's year, T.",
  "or.puzzle.star.hint.half":
    "Read the furthest and nearest distances off the graph. Half of their sum is a, in AU.",
  "or.puzzle.star.hint.all":
    "In AU, years and Suns, Kepler's law is simply M = a³ ÷ T². Work out a × a × a, then divide by T × T.",
  "or.puzzle.star.why":
    "For this path a = {a} AU and T = {T} years, and a³ ÷ T² = {m} Suns. This is how astronomers weigh every star that has something going round it.",
  "or.puzzle.higher": "How long does a higher satellite take?",
  "or.puzzle.higher.ask":
    "The Space Station goes round in about an hour and a half. A GPS satellite is about 4 times as far from the middle of the Earth. How long does it take?",
  "or.puzzle.higher.6": "6 hours",
  "or.puzzle.higher.12": "12 hours",
  "or.puzzle.higher.25": "25 hours",
  "or.puzzle.higher.why":
    "About 12 hours, which is 8 times as long. The path is 4 times as long, and the satellite goes round it at only half the speed. In Kepler's law, 4³ = 64, and the square root of 64 is 8.",
  "or.sat.on": "round the Earth",
  "or.sat.question": "Why doesn't a satellite fall down?",
  "or.sat.lead":
    "It does fall, all the time. But it is also moving sideways so fast that the ground curves away beneath it. Too slow and it hits the ground; too fast and it gets away.",
  "or.sat.watch": "hours once round",
  "or.sat.watch.in": "hours until it hits the ground",
  "or.sat.said.release": "Let go. Only the Earth's gravity acts on it now.",
  "or.sat.said.gone": "It has left for good: the Earth's pull can no longer turn it back.",
  "or.sat.said.far":
    "It has gone past {edge} 000 km, the edge of the drawing. It would be back after {time} hours.",
  "or.sat.said.in": "It has hit the ground, at {v} km/s.",
  "or.sat.part.star": "The Earth, seen from above its north side",
  "or.sat.part.planet": "Satellite",
  "or.sat.distance": "Distance from the middle of the Earth, r",
  "or.sat.distance.note": "{km} above the ground",
  "or.sat.time.axis": "Time (hours)",
  "or.sat.layer.arrows": "Its speed and the Earth's pull",
  "or.sat.track.distance.title": "How far it is from the middle of the Earth",
  "or.sat.track.distance.y": "Distance (thousand km)",
  "or.sat.track.distance.once": "Distance against time, until it has left or hit the ground",
  "or.sat.read.in": "It hits the ground",
  "or.sat.read.nearest": "Nearest to the middle of the Earth",
  "or.sat.read.furthest": "Furthest from the middle of the Earth",
  "or.sat.graph.title": "Time once round squared against size cubed",
  "or.sat.graph.x": "a³ ((10 000 km)³)",
  "or.sat.graph.y": "T² (hours²)",
  "or.sat.graph.caption": "Every path round the Earth lies on one straight line",
  "or.sat.graph.label":
    "Kepler's third law. At a cubed of {x} (10 000 km)³, T squared is {y} hours²",
  "or.sat.graph.none":
    "Kepler's third law. This satellite does not go round, so it has no point here",
  "or.sat.try.level":
    "Find the speed that keeps the satellite at the same height all the way round.",
  "or.sat.try.level.why":
    "At {v} km/s it falls just as fast as the ground curves away, once round in {hours} hours. It needs no engine: nothing slows it down.",
  "or.sat.try.lands": "Now slow it until it hits the ground.",
  "or.sat.try.lands.why":
    "At {v} km/s it falls faster than the ground curves away, and lands after {hours} hours. A circle from here needs {circle} km/s.",
  "or.sat.try.still":
    "The yellow line stands on one place on the equator. Find a distance and a speed that keep the satellite on that line. It must go round once while the Earth turns once, in 23.9 hours.",
  "or.sat.try.still.why":
    "At {r} thousand km and {v} km/s it goes round in {hours} hours, with the Earth. From the ground it never moves, so television and weather satellites are put here.",
  "or.sat.walk.lead":
    "T² = 4π²a³/GM takes the Earth to stand still. In truth whatever goes round it pulls it as well, and both move.",
  "or.sat.walk.label": "How heavy the satellite is",
  "or.sat.walk.unit": "Moons",
  "or.sat.walk.unitName": "times the mass of the Moon",
  "or.sat.walk.step": "one minute",
  "or.sat.walk.pair": "The Earth is pulled round too",
  "or.sat.walk.pair.words":
    "Both masses pull, so M should be M + m. That makes once round {minutes} minutes shorter.",
  "or.sat.walk.try":
    "Open Where the model breaks, and make the satellite heavier until its time once round is out by a minute.",
  "or.sat.walk.try.why":
    "The edge is {edge}. No satellite we have built comes anywhere near it: only the real Moon does.",
  "or.sat.why":
    "Gravity pulls the satellite towards the middle of the Earth with GMm/r². If it moves across at √(GM/r), that pull is exactly what a circle needs, whatever the satellite weighs. Further out the pull is weaker, so it goes slower, and has further to go: T² = 4π²a³/GM. About 42 200 km out that comes to one turn of the Earth, and the satellite stays over one place on the equator. At √2 times the circle's speed it has just enough energy to leave.",
  "or.sat.figure.label":
    "A satellite round the Earth. Up and down arrows change how fast the satellite starts. Enter lets it go or takes it back.",
  "or.sat.figure.hint":
    "Drag up or down to change its speed. The satellite is drawn much bigger than it is.",
  "or.sat.figure.scale": "The Earth and distances to scale; satellite drawn much bigger",
  "or.sat.readout": "v = {v} km/s, T = {time} hours",
  "or.sat.readout.in": "v = {v} km/s, it hits the ground",
} as const;

addMessages(words);
