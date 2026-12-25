// The force on a wire: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.force-on-a-wire.apparatus.title": "A push you can weigh",
  "sim.tour.force-on-a-wire.apparatus.text":
    "Two magnets stand on a balance, and a wire held by the stand hangs between them without touching. Send a current and the balance changes. Drag the wire to turn it. Beside the bench is the same from the end, and from above.",
  "sim.tour.force-on-a-wire.change.title": "Current, wire, angle and magnets",
  "sim.tour.force-on-a-wire.change.text":
    "Change how much current flows and which way, how long the wire is, how it is turned, and how far apart the magnets are. The formula with your numbers is under them.",
  "sim.tour.force-on-a-wire.see.title": "More to see",
  "sim.tour.force-on-a-wire.see.text":
    "Show or hide the field between the magnets under the stage. Here you can add the wire's own field, and put a letter on each part.",
  "sim.tour.force-on-a-wire.time.title": "Nothing here takes time",
  "sim.tour.force-on-a-wire.time.text":
    "The force is there as long as the current is, so there is nothing to slow down.",
  "sim.tour.force-on-a-wire.graph.title": "The force against each thing you change",
  "sim.tour.force-on-a-wire.graph.text":
    "Choose the current, the length or the angle. The red point is your wire.",

  "fw.name": "Force on a wire",
  "fw.on": "between two magnets, on a balance",
  "fw.question": "How can you weigh a push from a magnet?",
  "fw.lead":
    "A wire with a current in it is pushed when it crosses a magnet's field. The wire is held still, so the magnets feel the same push the other way, and the balance under them shows it.",
  "fw.watch": "g on the balance",
  "fw.unit.a": "amperes",
  "fw.unit.cm": "centimetres",
  "fw.unit.deg": "degrees",
  "fw.time": "The force is there as long as the current is.",

  "fw.current": "Current, I",
  "fw.current.note": "Less than 0 sends it the other way",
  "fw.current.back": "It now flows the other way",
  "fw.wire": "Length of the wire, L",
  "fw.wire.note": "The level part. The poles are 6 cm long",
  "fw.angle": "Between the wire and the field, θ",
  "fw.angle.note": "At 0° the wire lies along the field",
  "fw.angle.least": "Turned below {a}°, this wire would touch the magnets",
  "fw.gap": "Between the magnets",
  "fw.gap.note": "The field in the middle is B = {b}",
  "fw.reverse": "Reverse the current",
  "fw.swap": "Swap the magnets",
  "fw.said.up": "The wire is pushed up, so the magnets are pushed down onto the balance.",
  "fw.said.down": "The wire is pushed down, so the magnets are lifted, and the balance shows less.",
  "fw.said.none": "There is no push on the wire.",

  "fw.tool.lines": "Field lines",
  "fw.tool.lines.does": "The field between the magnets, from north to south",
  "fw.layer.own": "Add the wire's own field, drawn stronger than it is",
  "fw.layer.labels": "Letters on the parts",
  "fw.part.magnets": "Two magnets in an aluminium holder",
  "fw.part.wire": "Wire, a copper track on a card",
  "fw.part.balance": "Balance, set to zero with no current",
  "fw.part.supply": "Supply, showing the current",
  "fw.part.stand": "Stand that holds the wire still",
  "fw.figure.label":
    "Two magnets standing on a digital balance with a gap between them, and a wire on a card hanging in the gap from a stand, joined to a supply. The balance shows {g}",
  "fw.in.title": "From the end, and from above",
  "fw.in.title.own": "The wire's own field is drawn stronger than it is",
  "fw.in.reads": "B = {b}, F = {f}",
  "fw.in.end": "from the end of the wire",
  "fw.in.above": "from above, {a}° to the field",
  "fw.in.field": "Field",
  "fw.in.current": "Current",
  "fw.in.force": "Force on the wire",
  "fw.in.label":
    "The wire between the magnets, from the end and from above. {reads}. The force on the wire is {way}. The wire is at {a} degrees to the field.",
  "fw.hint": "Drag the wire to turn it",

  "fw.formula.force": "A stronger field, more current or more wire across the field: more push",
  "fw.formula.balance": "The balance shows a push as the mass that would weigh as much",
  "fw.row.force": "Force, really",
  "fw.row.same": "as the formula says",
  "fw.row.share": "{p}% of the formula's",
  "fw.row.wire": "The wire is pushed",
  "fw.row.magnets": "The magnets are pushed",
  "fw.way.up": "up",
  "fw.way.down": "down",
  "fw.way.none": "neither way",
  "fw.is.up": "The wire is pushed up",
  "fw.is.down": "The wire is pushed down",
  "fw.is.none": "No push on the wire",
  "fw.why.force":
    "The push is at right angles to both the wire and the field. Point the first finger of your left hand along the field and the second along the current: your thumb shows the push.",
  "fw.why.long":
    "Only the part of the wire that is in the field is pushed. Past the ends of the poles there is a little field left, and then hardly any.",
  "fw.why.along":
    "The wire lies along the field. Only current that crosses the field is pushed, and here none does.",
  "fw.why.off": "With no current there is nothing for the field to push on.",

  "fw.read.balance": "Balance",
  "fw.read.force": "Force on the wire, F",
  "fw.read.formula": "By F = BIL sin θ",
  "fw.read.field": "Field in the middle, B",
  "fw.read.way": "The wire is pushed",

  "fw.graph.y": "Force on the wire (mN)",
  "fw.graph.current": "Current",
  "fw.graph.current.title": "Force for each current",
  "fw.graph.current.x": "Current, I (A)",
  "fw.graph.current.caption": "Straight through zero: its slope is B × L",
  "fw.graph.wire": "Length",
  "fw.graph.wire.title": "Force for each length",
  "fw.graph.wire.x": "Length of the wire, L (cm)",
  "fw.graph.wire.caption": "It levels off past the ends of the poles",
  "fw.graph.angle": "Angle",
  "fw.graph.angle.title": "Force at each angle",
  "fw.graph.angle.x": "Between the wire and the field, θ (°)",
  "fw.graph.angle.caption": "It follows sin θ: most straight across, none along",
  "fw.graph.angle.touch": "It begins where the wire is just clear of the magnets",
  "fw.graph.label": "The force on the wire is {f}, {way}.",

  "fw.walk.lead":
    "F = BIL takes the field to be the same all along the wire. Between the magnets it nearly is. Past the ends of the poles it fades, and wire out there is hardly pushed at all.",
  "fw.walk.label": "Length of a wire with 4 A in it",
  "fw.walk.formula": "Force by F = BIL",
  "fw.walk.full": "Force on the real wire",
  "fw.walk.step": "the smallest step of the balance, 0.01 g or about 0.1 mN",
  "fw.walk.steps": "steps of the balance",
  "fw.walk.fades": "The field fades past the poles",
  "fw.walk.fades.words": "This wire feels {p}% of what the formula says.",
  "fw.walk.try": "Make the wire longer until the balance shows that F = BIL is wrong.",
  "fw.walk.try.why":
    "Past {edge} the balance can tell. The L in F = BIL is the length in an even field, not the length of the wire.",

  "fw.try.double": "Make the current twice as large. Guess first: what will the balance show?",
  "fw.try.double.why": "Twice as much: {from} became {to}. Twice the current, twice the push.",
  "fw.try.down": "Make the balance show less than zero. There are two ways to do it.",
  "fw.try.down.why":
    "It shows {g}: the magnets are lifted a little. Turn round the current or the field and the push turns round.",
  "fw.try.nothing": "With the current still on, turn the wire until there is no push at all.",
  "fw.try.nothing.why":
    "The wire now lies along the field. A field pushes only on current that goes across it.",
  "fw.try.long":
    "Turn the wire back to 90°. Try one 5 cm long, then one 10 cm long. Is the push twice as much?",
  "fw.try.long.why":
    "No: from {from} cm to {to} cm it is only {times} times. The magnets are 6 cm long, and the wire past them is hardly in the field.",

  "fw.puzzle.both": "Turn both round",
  "fw.puzzle.both.ask":
    "The wire is pushed up. The current is about to be reversed, and the magnets swapped, both at once. Which way will the wire be pushed?",
  "fw.puzzle.both.down": "Down",
  "fw.puzzle.both.none": "Neither way",
  "fw.puzzle.both.same": "Still up",
  "fw.puzzle.both.why":
    "Each one alone turns the push round, so the two together bring it back to where it was. That is how some motors run on alternating current.",
  "fw.puzzle.turn": "Turned to 30°",
  "fw.puzzle.turn.ask":
    "The wire lies straight across the field, at 90°. It is about to be turned to 30°. What will be left of the push?",
  "fw.puzzle.turn.third": "A third of it",
  "fw.puzzle.turn.half": "About half of it",
  "fw.puzzle.turn.same": "All of it",
  "fw.puzzle.turn.why":
    "The push goes as sin θ, the share of the wire that lies across the field, and sin 30° is a half.",
  "fw.puzzle.weigh": "Weigh a current",
  "fw.puzzle.weigh.ask":
    "The supply's display is broken. Use the balance and the field between the magnets to find the current.",
  "fw.puzzle.weigh.label": "The current, I",
  "fw.puzzle.weigh.hint.force":
    "Find the force first. 1 g on the balance is a force of 9.81 mN, and F is also shown over the picture.",
  "fw.puzzle.weigh.hint.field":
    "F = BIL, so I = F ÷ (B × L). The field B is under Between the magnets, and the wire is 3 cm long.",
  "fw.puzzle.weigh.hint.all":
    "With F in mN, B in mT and L in metres, I = F ÷ (B × 0.03) is in amperes.",
  "fw.puzzle.weigh.why":
    "It is {i} A. For seventy years the ampere itself was defined by the force between wires, and measured on a balance.",

  "fw.why":
    "A magnetic field pushes on charge that moves across it. A current is a great deal of charge on the move, so the wire that carries it is pushed: F = BIL sin θ, where B is the field, I the current, L the length of wire in the field and θ the angle between them. The push is at right angles to both. The wire pushes back on the magnets just as hard, and that is what the balance weighs. Motors and loudspeakers work by this push.",
} as const;

addMessages(words);
