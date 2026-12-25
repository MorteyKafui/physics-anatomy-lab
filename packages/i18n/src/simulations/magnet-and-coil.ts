// The magnet and coil: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.magnet-and-coil.apparatus.title": "Move a magnet, make a current",
  "sim.tour.magnet-and-coil.apparatus.text":
    "A magnet slides in a clear tube through a coil of wire, and the coil is joined to a meter. Drag the magnet with your hand and watch the needle. Beside the bench is a cut through the coil.",
  "sim.tour.magnet-and-coil.change.title": "Speed, turns and poles",
  "sim.tour.magnet-and-coil.change.text":
    "Choose how fast the magnet goes, how many turns the coil has and which pole goes first. A generator is the second kind: there the coil turns between two magnets.",
  "sim.tour.magnet-and-coil.see.title": "More to see",
  "sim.tour.magnet-and-coil.see.text":
    "Show or hide the magnet's field under the stage. Here you can put a letter on each part.",
  "sim.tour.magnet-and-coil.time.title": "Slowed down to watch",
  "sim.tour.magnet-and-coil.time.text":
    "The magnet is through in half a second, so it is shown ten times slower. You can have it at its real speed, or slower still.",
  "sim.tour.magnet-and-coil.graph.title": "The kicks, as they happen",
  "sim.tour.magnet-and-coil.graph.text":
    "The graph draws itself as the magnet goes: the e.m.f., the flux through the coil, or the push on the magnet. The others show what the highest e.m.f. depends on.",

  "mc.name": "Magnet and coil",
  "mc.on": "a current without a battery",
  "mc.push.question": "How does a moving magnet make a current?",
  "mc.push.lead":
    "Nothing touches the coil. But as the magnet moves, the field through the coil changes, and while it changes there is an e.m.f. in the wire. Hold the magnet still and there is none.",
  "mc.turn.question": "How does turning a handle make electricity?",
  "mc.turn.lead":
    "A coil turns between two magnets. Facing the field, a lot of it goes through the coil; edge on, none does. So the field through it is always changing, and there is an e.m.f. in the wire.",
  "mc.watch": "V at the highest",
  "mc.unit.ms": "metres per second",
  "mc.unit.turns": "turns",
  "mc.unit.mt": "millitesla",
  "mc.unit.rate": "turns/s",
  "mc.unit.rate.name": "turns of the handle each second",
  "mc.time.ms": "Time (ms)",
  "mc.time.s": "Time (s)",
  "mc.time.note": "This is its real speed.",
  "mc.rate.real": "Real speed",
  "mc.rate.five": "5 times slower",
  "mc.rate.ten": "10 times slower",
  "mc.rate.fifty": "50 times slower",

  "mc.look": "What moves",
  "mc.look.push": "The magnet",
  "mc.look.turn": "The coil (generator)",
  "mc.speed": "Speed of the magnet",
  "mc.turns": "Turns on the coil, N",
  "mc.turns.note": "The coil and the meter together are {r} Ω",
  "mc.first": "Which pole goes in first",
  "mc.first.north": "North",
  "mc.first.south": "South",
  "mc.rate": "How fast it turns, f",
  "mc.loops": "Turns on the coil, N",
  "mc.field": "Field between the magnets, B",
  "mc.rings": "How the coil is joined to the meter",
  "mc.rings.whole": "Two whole rings",
  "mc.rings.split": "One split ring",
  "mc.rings.whole.note": "Each end of the coil keeps to its own wire",
  "mc.rings.split.note": "The two ends change wires every half turn",
  "mc.switch.open": "Open the switch",
  "mc.switch.close": "Close the switch",
  "mc.said.open": "The switch is open. No current can flow.",
  "mc.said.closed": "The switch is closed. A current can flow.",
  "mc.run.push": "Send the magnet through",
  "mc.run.push.hold": "Put the magnet back",
  "mc.run.push.said": "The winder pulls the magnet through the coil.",
  "mc.run.push.end": "The magnet is out on the other side, and the needle is back at zero.",
  "mc.run.turn": "Turn the handle",
  "mc.run.turn.hold": "Stop turning",
  "mc.run.turn.said": "The coil turns between the magnets.",

  "mc.tool.lines": "Field lines",
  "mc.tool.lines.does": "The magnet's field, where it goes through the coil",
  "mc.layer.labels": "Letters on the parts",
  "mc.part.magnet": "Bar magnet, red at its north pole",
  "mc.part.coil": "Coil of copper wire",
  "mc.part.tube": "Clear tube the magnet slides in",
  "mc.part.winder": "Winder, which pulls the magnet by a thread",
  "mc.part.switch": "Switch",
  "mc.part.meter.push": "Meter, in milliamperes, with zero in the middle",
  "mc.part.meter.turn": "Meter, in volts, with zero in the middle",
  "mc.part.field": "Two magnets, with the field between them",
  "mc.part.loop": "Coil that turns, one side marked",
  "mc.part.rings": "Rings that join the turning coil to the wires",
  "mc.part.shaft": "Shaft and handle",
  "mc.meter.top": "highest {v}",
  "mc.figure.push":
    "A bar magnet in a clear tube that goes through a coil of copper wire, with a winder to pull it, a switch, and a meter with zero in the middle",
  "mc.figure.turn":
    "A coil of copper wire on a shaft between two magnets, with a handle to turn it, brass rings, and a meter with zero in the middle",
  "mc.in.push": "A cut through the coil",
  "mc.in.push.label":
    "A cut through the coil with the magnet and its field lines moving through it, the current in the wire, the poles the coil then has, and the push on the magnet, which is always against the way it goes.",
  "mc.in.turn": "The coil from the end of its shaft",
  "mc.in.turn.label":
    "The coil seen from the end of its shaft, turning in the field that goes across from the north pole to the south pole, with the way its e.m.f. drives.",
  "mc.in.field": "Field",
  "mc.in.current": "Current, toward you ● or away ×",
  "mc.in.drives": "E.m.f., toward you ● or away ×",
  "mc.in.back": "Push on the magnet",
  "mc.hint.push": "Drag the magnet through the coil, then hold it still",
  "mc.hint.turn": "Turn the handle and watch the needle",

  "mc.formula.emf":
    "The turns, times how fast the flux through each one changes: here {r} mWb every second at most",
  "mc.formula.current": "What the e.m.f. can drive round the coil and the meter",
  "mc.formula.current.open": "With the switch open the e.m.f. has no way round",
  "mc.formula.generator":
    "At its highest: the turns, the field, the coil's area, and how fast it goes round",
  "mc.row.emf": "Highest e.m.f.",
  "mc.row.current": "Highest current",
  "mc.row.push": "Hardest push back on the magnet",
  "mc.row.pole": "The end of the coil the magnet comes to",
  "mc.row.peak": "Highest e.m.f., E₀",
  "mc.row.often": "It rises and falls",
  "mc.row.often.value": "{n} times a second",
  "mc.row.way": "The current would go",
  "mc.pole.north": "acts as a north pole",
  "mc.pole.south": "acts as a south pole",
  "mc.pole.none": "is no pole at all",
  "mc.way.one": "one way only",
  "mc.way.both": "one way, then the other",
  "mc.is.open": "An e.m.f., but no current",
  "mc.is.closed": "Two kicks, one each way",
  "mc.is.direct": "Always the same way",
  "mc.is.alternating": "Alternating: one way, then the other",
  "mc.why.push":
    "Going in, the magnet puts more flux through the coil; coming out, less. So the needle kicks one way and then the other. The current makes the coil a magnet that is always against the change: it pushes the magnet away as it comes, and pulls it back as it leaves.",
  "mc.why.open":
    "The flux still changes, so the e.m.f. is still there. With no current the coil is no magnet, so nothing pushes back.",
  "mc.why.turn":
    "The e.m.f. is highest when the coil is edge on. There is no flux through it then, but it is changing fastest. Each half turn the coil faces the other way, so the e.m.f. turns round.",
  "mc.why.split":
    "The e.m.f. in the coil still turns round each half turn. At that same moment the split ring changes the ends over, so the meter always sees it the same way round.",

  "mc.read.emf": "Highest e.m.f., N × ΔΦ ÷ Δt",
  "mc.read.current": "Highest current, really",
  "mc.read.ohms": "Resistance, coil and meter",
  "mc.read.henries": "The coil's own inductance, L",
  "mc.read.push": "Hardest push back",
  "mc.read.is": "What it gives",
  "mc.read.peak": "Highest e.m.f., NBA × 2πf",
  "mc.read.period": "Time for one turn",
  "mc.read.flux": "Flux through one turn, facing the field",
  "mc.readout.turns": "{n} turns",

  "mc.graph.y.emf": "Highest e.m.f. (V)",
  "mc.graph.y.current": "Highest current (mA)",
  "mc.graph.speed": "Speed",
  "mc.graph.speed.title": "E.m.f. for each speed",
  "mc.graph.speed.x": "Speed of the magnet (m/s)",
  "mc.graph.speed.caption": "Straight: twice the speed, twice the e.m.f.",
  "mc.graph.turns": "Turns",
  "mc.graph.turns.title": "E.m.f. for each number of turns",
  "mc.graph.turns.x": "Turns on the coil, N",
  "mc.graph.turns.caption": "Straight: each turn adds the same",
  "mc.graph.flow": "Current",
  "mc.graph.flow.title": "Current for each number of turns",
  "mc.graph.flow.caption": "It levels off: more turns are more wire for the current to go through",
  "mc.graph.rate": "Turning",
  "mc.graph.rate.title": "E.m.f. for each rate of turning",
  "mc.graph.rate.x": "Turns of the handle each second, f",
  "mc.graph.rate.caption": "Straight: twice as fast, twice the e.m.f.",
  "mc.graph.field": "Field",
  "mc.graph.field.title": "E.m.f. for each field",
  "mc.graph.field.x": "Field between the magnets, B (mT)",
  "mc.graph.field.caption": "Straight: twice the field, twice the e.m.f.",
  "mc.graph.label": "The highest is {v}.",

  "mc.track.emf": "E.m.f.",
  "mc.track.emf.title": "E.m.f. as the magnet goes through",
  "mc.track.emf.y": "E.m.f. (V)",
  "mc.track.emf.north":
    "The e.m.f. dips below zero as the magnet goes in, is zero at the middle, and rises above zero as it comes out.",
  "mc.track.emf.south":
    "The e.m.f. rises above zero as the magnet goes in, is zero at the middle, and dips below zero as it comes out.",
  "mc.track.flux": "Flux",
  "mc.track.flux.title": "Flux through one turn",
  "mc.track.flux.y": "Flux (µWb)",
  "mc.track.flux.label":
    "The flux through the coil grows as the magnet comes, is greatest with the magnet in the middle, and falls away again.",
  "mc.track.flux.turn":
    "The flux through the coil is greatest facing the field, zero edge on, and the other way after half a turn.",
  "mc.track.push": "Push back",
  "mc.track.push.title": "Push of the coil on the magnet",
  "mc.track.push.y": "Push (mN)",
  "mc.track.push.label":
    "The push on the magnet is below zero, against the way it goes, both going in and coming out.",
  "mc.track.out": "E.m.f.",
  "mc.track.out.title": "E.m.f. at the meter",
  "mc.track.out.whole": "The e.m.f. rises and falls in a smooth wave, above zero and below it.",
  "mc.track.out.split": "The e.m.f. rises and falls twice in each turn and never goes below zero.",

  "mc.walk.lead":
    "I = E ÷ R takes the current to follow the e.m.f. at once. But a changing current makes a changing field of its own, and the coil resists that too. A hand is too slow for it to show. Fire the magnet through and it does.",
  "mc.walk.label": "Speed of a magnet through 600 turns",
  "mc.walk.formula": "Highest current by I = E ÷ R",
  "mc.walk.full": "Highest current in the real coil",
  "mc.walk.step": "the smallest step you can see on a scale of this size, 5 mA",
  "mc.walk.steps": "steps of the scale",
  "mc.walk.own": "The coil's own inductance holds the current back",
  "mc.walk.own.words":
    "The current gets to {p}% of what the formula says. It needs about {ms} ms to catch up.",
  "mc.walk.try": "Send the magnet through faster and faster until I = E ÷ R is wrong.",
  "mc.walk.try.why":
    "Past {edge} the kick is over before the current has caught up. Every coil does this. It is why motors and transformers need more than Ohm's law.",

  "mc.try.faster": "Send the magnet through twice as fast. Guess first: what will the e.m.f. be?",
  "mc.try.faster.why": "Twice as much: {from} became {to}. The same flux changes in half the time.",
  "mc.try.other": "Make the needle kick to the other side first.",
  "mc.try.other.why":
    "With the south pole first the flux is the other way round, so both kicks are too. Moving the magnet the other way would do the same.",
  "mc.try.turns": "Give the coil twice as many turns. Is the current twice as much as well?",
  "mc.try.turns.why":
    "The e.m.f. is twice as much, but the current only went from {from} to {to}. Twice the turns are twice the wire, and the resistance went from {r} Ω to {r2} Ω.",
  "mc.try.free": "The coil pushes back on the magnet. Find a way to make it stop.",
  "mc.try.free.why":
    "With the switch open there is no current, so the coil is no magnet. The e.m.f. of {v} is still there. It is the current that costs you a push, and that push is where the energy comes from.",
  "mc.try.quicker": "Turn the coil twice as fast. What two things change on the graph?",
  "mc.try.quicker.why":
    "It is twice as high, {from} to {to}, and it comes twice as often. In a real generator the two always go together.",
  "mc.try.same":
    "Turn the coil at another rate, and change something else to have the same highest e.m.f. as before.",
  "mc.try.same.why":
    "Still about {v}. The highest e.m.f. is N × B × A × 2πf, so what one of them loses another can make up.",
  "mc.try.oneway": "Make the needle stay on one side of zero.",
  "mc.try.oneway.why":
    "The split ring changes the ends over just as the e.m.f. turns round. It is called a commutator, and it makes the current direct. It still rises and falls.",

  "mc.puzzle.faster": "Twice as fast",
  "mc.puzzle.faster.ask":
    "The magnet is about to go through at 1 m/s in place of 0.5 m/s. How will each kick on the graph change?",
  "mc.puzzle.faster.taller": "Twice as tall, and as long as before",
  "mc.puzzle.faster.shorter": "Twice as tall, and half as long",
  "mc.puzzle.faster.longer": "Twice as tall, and twice as long",
  "mc.puzzle.faster.why":
    "The same flux goes into the coil, only in half the time. So the area of each kick, its height times how long it lasts, stays the same.",
  "mc.puzzle.open": "Switch open",
  "mc.puzzle.open.ask":
    "The switch is about to be opened, and the magnet sent through again. What will there still be?",
  "mc.puzzle.open.both": "An e.m.f. and a current",
  "mc.puzzle.open.emf": "An e.m.f., but no current",
  "mc.puzzle.open.none": "Neither",
  "mc.puzzle.open.why":
    "The e.m.f. comes from the changing flux, and that does not need a circuit. A current does. Look at the needle, and then at the graph.",
  "mc.puzzle.turns": "Count the turns",
  "mc.puzzle.turns.ask":
    "Nobody knows how many turns this generator's coil has, and it is sealed. Turn the handle and work it out. The coil's area is 0.0020 m².",
  "mc.puzzle.turns.label": "Turns on the coil, N",
  "mc.puzzle.turns.hint.top":
    "Turn the handle for at least a quarter of a turn, and read the highest e.m.f. on the meter.",
  "mc.puzzle.turns.hint.formula": "E₀ = N × B × A × 2πf. You know everything in it but N.",
  "mc.puzzle.turns.hint.all":
    "N = E₀ ÷ (B × A × 2πf), with E₀ in volts, B in tesla (80 mT is 0.080 T) and A = {a} m².",
  "mc.puzzle.turns.why":
    "It has {n} turns. Each turn adds the same e.m.f., so the whole coil's tells you how many there are.",

  "mc.push.why":
    "Flux, Φ, is how much of a field goes through a loop. When it changes there is an e.m.f. in the loop, and every turn of a coil adds its own: E = −N ΔΦ/Δt, which is Faraday's law. The minus sign is Lenz's law: the current it drives always acts against the change. If it helped the change instead, a push would start a current that pulled harder and harder, and you would have energy for nothing. As it is, you do work against the push, and that work is the energy in the current. Dynamos, card readers and electric guitars all work this way.",
  "mc.turn.why":
    "The flux through a turning coil is Φ = BA cos(2πft): a lot when it faces the field, none when it is edge on. The e.m.f. is how fast that changes, times the turns: E = NBA × 2πf × sin(2πft). So it is highest when the flux is zero, and it turns round every half turn. Power stations do the same with much larger coils, turned by steam, wind or falling water.",
} as const;

addMessages(words);
