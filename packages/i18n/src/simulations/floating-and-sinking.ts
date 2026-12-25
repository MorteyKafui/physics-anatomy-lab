// Floating and sinking: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.floating-and-sinking.apparatus.title": "One block, two ways to weigh it",
  "sim.tour.floating-and-sinking.apparatus.text":
    "A block hangs from a newtonmeter over a beaker of liquid, and the beaker stands on a balance set to zero. Drag the block down into the liquid. The newtonmeter loses, and the balance gains just as much.",
  "sim.tour.floating-and-sinking.change.title": "The block and the liquid",
  "sim.tour.floating-and-sinking.change.text":
    "Choose what the block is made of, how tall it is and how hollow, and what liquid it goes into. The formulas with your numbers are under them.",
  "sim.tour.floating-and-sinking.see.title": "More to see",
  "sim.tour.floating-and-sinking.see.text":
    "Show or hide the liquid's pressure under the stage. Here you can put a letter on each part.",
  "sim.tour.floating-and-sinking.time.title": "Shown at rest",
  "sim.tour.floating-and-sinking.time.text":
    "The block is always shown once it and the liquid are still, so there is nothing to slow down.",
  "sim.tour.floating-and-sinking.graph.title": "Force against depth",
  "sim.tour.floating-and-sinking.graph.text":
    "Choose the pull on the newtonmeter or the upthrust. The red point is your block.",

  "fl.name": "Floating and sinking",
  "fl.on": "weighed from above and below",
  "fl.question": "Why does a steel ship float when a steel pin sinks?",
  "fl.lead":
    "A liquid pushes up on anything in it, as hard as the weight of the liquid that was moved out of the way. If that is enough to carry the whole weight, the thing floats.",
  "fl.watch": "N of upthrust",
  "fl.unit.cm": "centimetres",
  "fl.unit.mm": "millimetres",
  "fl.unit.percent": "per cent",
  "fl.unit.density": "grams per cubic centimetre",
  "fl.time": "It is shown once everything is still.",

  "fl.down": "How far it is let down",
  "fl.down.note": "From the surface to the bottom of the block",
  "fl.down.slack": "The thread is slack. It floats {d} cm deep",
  "fl.material": "The block is made of (g/cm³)",
  "fl.material.cork": "Cork, {d}",
  "fl.material.pine": "Pine, {d}",
  "fl.material.ice": "Ice, {d}",
  "fl.material.polythene": "Polythene, {d}",
  "fl.material.aluminium": "Aluminium, {d}",
  "fl.material.iron": "Iron, {d}",
  "fl.hollow": "Hollow inside",
  "fl.hollow.note": "With its hole it is {d}, and {m}",
  "fl.liquid": "The liquid (g/cm³)",
  "fl.liquid.ethanol": "Ethanol, {d}",
  "fl.liquid.oil": "Cooking oil, {d}",
  "fl.liquid.water": "Water, {d}",
  "fl.liquid.sea": "Sea water, {d}",
  "fl.liquid.glycerol": "Glycerol, {d}",
  "fl.liquid.mercury": "Mercury, {d}",
  "fl.height": "Height of the block",
  "fl.height.note": "It is 6 cm wide each way",
  "fl.lower": "Lower it in",
  "fl.raise": "Lift it out",
  "fl.hint": "Drag the block up and down",

  "fl.tool.pressure": "Pressure",
  "fl.tool.pressure.does": "How hard the liquid presses on each side",
  "fl.layer.labels": "Letters on the parts",
  "fl.part.newtonmeter": "Newtonmeter, which shows the pull in the thread",
  "fl.part.block": "Block",
  "fl.part.liquid": "Beaker of liquid",
  "fl.part.balance": "Balance, set to zero before the block went in",
  "fl.part.stand": "Stand",
  "fl.figure.label":
    "A block on a thread from a newtonmeter, over a beaker of liquid on a balance. {is}. The newtonmeter shows {n} and the balance {g}",
  "fl.in.title": "The forces on the block",
  "fl.in.weight": "Weight, W",
  "fl.in.upthrust": "Upthrust, U",
  "fl.in.pull": "Pull of the thread, T",
  "fl.in.pressure": "Pressure",
  "fl.in.label":
    "A cut through the beaker. The liquid presses on the block from every side, harder the deeper it is, so it presses more on the bottom than on the top. {reads}",

  "fl.formula.weight":
    "The pull of the Earth on the block. Its mass is in grams, so ÷ 1000 gives newtons",
  "fl.formula.upthrust":
    "The weight of the liquid moved out of the way: its density in g/cm³, times its volume in cm³",
  "fl.formula.pull": "What is left for the thread to carry",
  "fl.row.under": "Of the block, under the surface",
  "fl.row.density": "Block, and liquid",
  "fl.row.density.value": "{d} and {l} g/cm³",
  "fl.row.less": "it can float",
  "fl.row.more": "it sinks",
  "fl.is.out": "The block is out of the liquid",
  "fl.is.partly": "The block is partly under",
  "fl.is.under": "The block is all under",
  "fl.is.floats": "The block floats",
  "fl.why.out": "Out of the liquid the thread carries all of its weight.",
  "fl.why.out.light":
    "Out of the liquid the thread carries all of its weight. It is less dense than the liquid, so it will float.",
  "fl.why.partly":
    "The deeper it goes, the more liquid it moves out of the way, so the upthrust grows. What the newtonmeter loses, the balance gains.",
  "fl.why.under":
    "It is all under, so it cannot move any more liquid out of the way. The pressure grows with depth on the top and on the bottom alike, and the difference stays the same.",
  "fl.why.floats":
    "It has moved its own weight of liquid out of the way, so the upthrust carries it and the thread is slack.",

  "fl.read.weight": "Weight, W",
  "fl.read.upthrust": "Upthrust, U",
  "fl.read.pull": "Newtonmeter, T",
  "fl.read.aside": "Liquid moved out of the way",
  "fl.read.balance": "Balance",
  "fl.read.density": "Density of the block, hole and all",
  "fl.read.is": "Now",

  "fl.graph.x": "How far it is let down (cm)",
  "fl.graph.pull": "Newtonmeter",
  "fl.graph.pull.title": "What the newtonmeter shows at each depth",
  "fl.graph.pull.y": "Pull (N)",
  "fl.graph.pull.sinks": "It falls until the block is all under, then stays the same",
  "fl.graph.pull.floats": "It falls to nothing: the block floats",
  "fl.graph.upthrust": "Upthrust",
  "fl.graph.upthrust.title": "Upthrust at each depth",
  "fl.graph.upthrust.y": "Upthrust (N)",
  "fl.graph.upthrust.sinks": "It grows until the block is all under, then stays the same",
  "fl.graph.upthrust.floats": "It grows until it is as much as the weight, and no more",
  "fl.graph.label": "Let down {d} cm, the newtonmeter shows {t} and the upthrust is {u}.",

  "fl.walk.lead":
    "Upthrust alone says that anything denser than water sinks. But a surface of water pulls itself tight, like a skin, and it can hold up something very small. For a ship that is nothing. For a pin laid down with care it is everything.",
  "fl.walk.label": "Thickness of a steel pin laid on water",
  "fl.walk.formula": "Share of its weight that upthrust can hold",
  "fl.walk.full": "Share that the water can really hold",
  "fl.walk.step": "a tenth of the pin's weight",
  "fl.walk.steps": "tenths of its weight",
  "fl.walk.skin": "Surface tension",
  "fl.walk.skin.words":
    "The surface dents and pulls up along both sides. With upthrust it can hold {p}% of the pin's weight, so the pin still sinks.",
  "fl.walk.skin.holds":
    "The surface dents and pulls up along both sides. It could hold {p}% of the pin's weight, so the pin stays on top.",
  "fl.walk.try": "Make the pin thinner until upthrust is not the whole story.",
  "fl.walk.try.why":
    "Below {edge} the surface matters. Weight goes as the thickness squared, and the pull of the surface hardly changes, so the thinner the pin, the more the surface wins. Pond skaters walk on water this way.",

  "fl.try.most":
    "Lower the block, and go on after it is all under. What happens to the newtonmeter?",
  "fl.try.most.why":
    "It stops falling. The upthrust is {u} and stays there, because the block can move no more water out of the way than its own volume.",
  "fl.try.ship": "Make iron float on water.",
  "fl.try.ship.why":
    "Hollowed out, it is {d} g/cm³ and the liquid is {l}. The iron is as dense as ever, but the block with its hole is not. That is how a ship floats.",
  "fl.try.higher": "With a block that floats, make it ride higher without changing the block.",
  "fl.try.higher.why":
    "It was {from}% under and is now {to}%. A denser liquid need not be moved so far out of the way to weigh as much. A ship rides higher in the sea than in a river.",
  "fl.try.mercury": "Can solid iron float? Find what it floats on.",
  "fl.try.mercury.why":
    "On mercury, which is 13.55 g/cm³ to iron's 7.87. Only the two densities count, not what is heavy or light. Mercury is poisonous, so this is one to try only here.",

  "fl.puzzle.deeper": "Deeper still",
  "fl.puzzle.deeper.ask":
    "The aluminium block is all under water, 5 cm down. It is about to go down to 10 cm. What will the newtonmeter do?",
  "fl.puzzle.deeper.less": "Show less",
  "fl.puzzle.deeper.same": "Stay the same",
  "fl.puzzle.deeper.more": "Show more",
  "fl.puzzle.deeper.why":
    "The pressure is greater down there, but by as much on the top of the block as on the bottom. Upthrust comes from the difference.",
  "fl.puzzle.heavier": "Iron for aluminium",
  "fl.puzzle.heavier.ask":
    "The aluminium block is about to be changed for an iron one of the same size, and nearly three times as heavy. Both are all under water. How will the upthrust change?",
  "fl.puzzle.heavier.more": "It will be greater",
  "fl.puzzle.heavier.same": "It will be the same",
  "fl.puzzle.heavier.less": "It will be less",
  "fl.puzzle.heavier.why":
    "The water cannot tell what is inside the block. It only counts how much of it was moved out of the way, and that is the same.",
  "fl.puzzle.metal": "What metal is it?",
  "fl.puzzle.metal.ask":
    "This block is painted, so you cannot see what it is. It hangs over water, 0.998 g/cm³. Find its density without measuring its size.",
  "fl.puzzle.metal.label": "Density of the block",
  "fl.puzzle.metal.hint.air":
    "Read the newtonmeter with the block out of the water. That is its weight.",
  "fl.puzzle.metal.hint.under":
    "Now lower it until it is all under and read it again. What it has lost is the weight of the same volume of water.",
  "fl.puzzle.metal.hint.all": "Its density is 0.998 × its weight ÷ what it lost.",
  "fl.puzzle.metal.why":
    "It is {d} g/cm³. The story is that Archimedes tested a king's crown for gold this way, over two thousand years ago.",

  "fl.why":
    "A liquid presses harder the deeper you go. So it presses up on the bottom of a block more than it presses down on the top, and the difference is the upthrust. It is as much as the weight of the liquid that would fill the same space: U = ρVg. That is Archimedes' principle. The block pushes down on the liquid just as hard, which is what the balance shows. If the block with everything in it is less dense than the liquid, it need only go part of the way under before the upthrust carries it, and it floats. It is that share under: its density divided by the liquid's. Nine tenths of an iceberg is under the sea for this reason.",
} as const;

addMessages(words);
