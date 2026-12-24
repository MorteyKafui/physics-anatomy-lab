// Balancing a metre rule: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.metre-rule.apparatus.title": "The rule, the stand and its loads",
  "sim.tour.metre-rule.apparatus.text":
    "A metre rule rests on a knife edge. Drag a load along the rule, or drag the stand under it. The red pointer shows when the rule is level.",
  "sim.tour.metre-rule.change.title": "Loads and places",
  "sim.tour.metre-rule.change.text":
    "Choose how heavy each load is and the mark it hangs from. Set a load to 0 g to take it off, or give the green one a mass to hang a third.",
  "sim.tour.metre-rule.see.title": "Measure the turning",
  "sim.tour.metre-rule.see.text":
    "Under the stage, show how far each load is from the knife edge, and how strongly each one turns the rule.",
  "sim.tour.metre-rule.time.title": "Pause the rule",
  "sim.tour.metre-rule.time.text":
    "The rule rocks, then comes to rest. Pause to hold it as it is, and carry on when you are ready.",
  "sim.tour.metre-rule.graph.title": "Where it balances",
  "sim.tour.metre-rule.graph.text":
    "The line shows how far out the blue load must hang, for each mass, to balance the rule. The point is your blue load: bring it onto the line.",

  "ru.name": "Balancing a metre rule",
  "ru.on": "on a knife edge",
  "ru.question": "How can a small load balance a big one?",
  "ru.lead":
    "A load turns the rule more the heavier it is, and the further it hangs from the knife edge. The rule lies level when the turning to the left matches the turning to the right.",
  "ru.is.level": "It balances",
  "ru.is.left": "The left end goes down",
  "ru.is.right": "The right end goes down",
  "ru.watch.level": "N cm between the two sides: it balances",
  "ru.watch.left": "N cm more turning to the left",
  "ru.watch.right": "N cm more turning to the right",
  "ru.part.rule": "Metre rule",
  "ru.part.stand": "Stand with a knife edge",
  "ru.part.orange": "Orange load",
  "ru.part.blue": "Blue load",
  "ru.orange.mass": "Orange load",
  "ru.orange.at": "Orange hangs at the mark",
  "ru.blue.mass": "Blue load",
  "ru.blue.at": "Blue hangs at the mark",
  "ru.load.note": "{cm} cm from the knife edge",
  "ru.load.none": "Taken off: give it a mass to hang it here",
  "ru.pivot": "Knife edge under the mark",
  "ru.kind": "Rule",
  "ru.kind.plain": "Plain",
  "ru.kind.weighted": "With a brass plate",
  "ru.kind.plain.note": "Evenly made, so its weight acts at its middle",
  "ru.kind.weighted.note": "A plate under one end moves the place where its weight acts",
  "ru.push": "Give it a push",
  "ru.hold": "Hold it or let go",
  "ru.unit.g": "g",
  "ru.unit.gName": "grams",
  "ru.unit.cm": "cm",
  "ru.unit.cmName": "centimetres",
  "ru.tool.distances": "Distances",
  "ru.tool.distances.does": "Measures how far each load hangs from the knife edge.",
  "ru.tool.moments": "Turning effects",
  "ru.tool.moments.does":
    "Shows how strongly each thing turns the rule left or right: its weight times its distance.",
  "ru.layer.weights": "Weights as arrows",
  "ru.layer.labels": "Labels on the parts",
  "ru.read.verdict": "The rule",
  "ru.read.orange": "Orange's moment, W × d",
  "ru.read.blue": "Blue's moment, W × d",
  "ru.read.rule": "The rule's own moment",
  "ru.read.left": "All turning to the left",
  "ru.read.right": "All turning to the right",
  "ru.read.none": "none",
  "ru.read.to-left": "{n} N cm left",
  "ru.read.to-right": "{n} N cm right",
  "ru.time": "Real speed. A damper in the stand brings the rule to rest sooner than most.",
  "ru.balance.name": "Where it balances",
  "ru.balance.title": "How far out the blue load must hang",
  "ru.balance.x": "Blue load (g)",
  "ru.balance.y": "Distance from the knife edge (cm)",
  "ru.balance.caption": "On the line it balances. Half the load must hang twice as far out",
  "ru.balance.label":
    "The distance at which each blue load balances the rule: half the load, twice the distance. Yours is {x} g, {y} cm out. {is}",
  "ru.moments.name": "Left and right",
  "ru.moments.title": "Turning to the right against turning to the left",
  "ru.moments.x": "Turning to the left (N cm)",
  "ru.moments.y": "Turning to the right (N cm)",
  "ru.moments.caption": "Every balance lies on this line, where the two are equal",
  "ru.moments.label":
    "Turning to the right against turning to the left, with a line where the two are equal. Yours is {x} N cm to the left and {y} N cm to the right",
  "ru.try.half":
    "The orange load is twice as heavy as the blue one. Slide the blue load until the rule lies level.",
  "ru.try.half.why":
    "{m1} g at {d1} cm balances {m2} g at {d2} cm: half the load, twice as far out. Weight times distance is the same on both sides. This is the principle of moments.",
  "ru.try.lever":
    "Hold up a big load with one at least eight times lighter. Make one load 200 g and the other 20 g, and balance them.",
  "ru.try.lever.why":
    "{m2} g at {d2} cm holds up {m1} g at {d1} cm. A small push far from the pivot does the work of a big one near it: a crowbar, a wheelbarrow and a door handle all use this.",
  "ru.try.centre":
    "Take both loads off by setting them to 0 g, and choose the rule with a brass plate. Where must the knife edge go for it to balance alone?",
  "ru.try.centre.why":
    "At {cm} cm, not in the middle. All of its weight acts as if it were here: this is its centre of gravity. You can find it for anything that will balance.",
  "ru.try.weigh":
    "Weigh the rule with no scales. Hang just one load, and slide the knife edge until the rule balances.",
  "ru.try.weigh.why":
    "The load, {m} g at {d} cm, balances the rule's own weight, which acts {c} cm away on the other side. So the rule is {m} × {d} ÷ {c}, about {g} g.",
  "ru.walk.lead":
    "Take the orange and blue loads alone. Load × distance = load × distance leaves out the rule. That is safe only while the knife edge is under the rule's centre of gravity.",
  "ru.walk.label": "How far the knife edge is moved from the rule's middle, toward blue's side",
  "ru.walk.formula": "Blue load needed, by the loads alone",
  "ru.walk.full": "Blue load that really balances it",
  "ru.walk.step": "one 10 g slab, the smallest you can add",
  "ru.walk.steps": "slabs",
  "ru.walk.wood": "The rule's own weight turns it",
  "ru.walk.wood.words":
    "The wood's weight acts at its middle, now {cm} cm from the knife edge. The blue load needs {g} g more to hold it up.",
  "ru.walk.plate": "The brass plate turns it too",
  "ru.walk.plate.words":
    "The plate hangs {cm} cm out on blue's side, which does the work of {g} g of the blue load.",
  "ru.walk.try":
    "Open Where the model breaks, and move the knife edge away from the middle until the two loads alone give the wrong answer.",
  "ru.walk.try.why":
    "The edge is {edge}. So in the laboratory you balance the rule alone first and leave the knife edge there. If you must move it, count the rule as one more load, hung from its centre of gravity.",
  "ru.why":
    "A force turns things about a pivot. How strongly is its moment: the force times its distance from the pivot, W × d. Something stays level only when the moments to the left and to the right are equal. The rule has weight too, and it all acts as if from one place, its centre of gravity. With the knife edge there, the rule's own moment is nothing; anywhere else, it joins in.",
  "ru.figure.label": "Balancing a metre rule on a knife edge, with up to three loads",
  "ru.figure.stand": "The stand's knife edge",
  "ru.figure.orange": "The orange load",
  "ru.figure.blue": "The blue load",
  "ru.figure.pivot": "Under the {cm} centimetre mark. {is}",
  "ru.figure.load": "At the {cm} centimetre mark. {is}",
  "ru.figure.hint": "Drag a load along the rule, or drag the stand",
  "ru.readout": "{a} g and {b} g, knife edge at {p} cm",
  "ru.said.back": "It rocks, and comes back to level: it balances.",
  "ru.said.over": "It rocks, and goes back to where it leaned: it does not balance.",
  "ru.is.held": "It is held level",
  "ru.watch.held": "held level: which way will it go?",
  "ru.part.green": "Green load",
  "ru.green.mass": "Green load",
  "ru.green.at": "Green hangs at the mark",
  "ru.figure.green": "The green load",
  "ru.read.green": "Green's moment, W × d",
  "ru.readout.three": "{a} g, {b} g and {c} g, knife edge at {p} cm",
  "ru.said.push-held": "The props hold it, so it does not move. Let it go first.",
  "ru.said.held": "Held level on two props. Load it, say which way it will go, then let go.",
  "ru.said.let-go": "Let go. {is}.",
  "ru.sum.left": "left",
  "ru.sum.right": "right",
  "ru.of.orange": "the orange load",
  "ru.of.blue": "the blue load",
  "ru.of.green": "the green load",
  "ru.of.rule": "the rule",
  "ru.formula.weight":
    "A weight is a mass times g, the pull of gravity on each kilogram. This is {of}.",
  "ru.formula.left":
    "All the turning to the left: each weight on that side times its distance from the knife edge, added up.",
  "ru.formula.right":
    "All the turning to the right, in the same way. The rule balances when the two are equal.",
  "ru.row.orange": "Orange load, weight and distance",
  "ru.row.blue": "Blue load, weight and distance",
  "ru.row.green": "Green load, weight and distance",
  "ru.row.rule": "The rule itself, from its centre of gravity",
  "ru.row.left": "turns it left",
  "ru.row.right": "turns it right",
  "ru.row.none": "turns it neither way",
  "ru.happens.held": "Held level: work it out, then let go",
  "ru.happens.held.why":
    "The props push up on each end, so the rule cannot turn. Compare the two sides: the larger one goes down when you let go.",
  "ru.happens.level": "The two sides are equal: it balances",
  "ru.happens.level.why":
    "Each side turns the rule as strongly as the other, so nothing is left over to turn it.",
  "ru.happens.left": "More turning to the left",
  "ru.happens.left.why":
    "The left side turns it more strongly, so that end goes down until a peg stops it. Move weight outwards on the right, or inwards on the left.",
  "ru.happens.right": "More turning to the right",
  "ru.happens.right.why":
    "The right side turns it more strongly, so that end goes down until a peg stops it. Move weight outwards on the left, or inwards on the right.",
  "ru.try.three":
    "Give the green load a mass, so three loads hang from the rule, and balance them all.",
  "ru.try.three.why":
    "{left} N cm to the left and {right} N cm to the right. However many loads there are, only the two totals matter.",
  "ru.puzzle.left": "The left end goes down",
  "ru.puzzle.level": "It stays level",
  "ru.puzzle.right": "The right end goes down",
  "ru.puzzle.far": "Heavy and near, or light and far?",
  "ru.puzzle.far.ask":
    "The rule is held level. 200 g hangs 10 cm to the left, and 60 g hangs 40 cm to the right. What happens when it is let go?",
  "ru.puzzle.far.why":
    "200 × 10 is 2000 on the left, and 60 × 40 is 2400 on the right. The lighter load wins, because it is four times as far out.",
  "ru.puzzle.three": "Three loads: which way?",
  "ru.puzzle.three.ask":
    "The rule is held level. 120 g hangs 30 cm to the left. On the right, 60 g hangs 20 cm out and another 60 g hangs 40 cm out. What happens when it is let go?",
  "ru.puzzle.three.why":
    "On the left, 120 × 30 is 3600. On the right, 60 × 20 and 60 × 40 add up to 3600 too. Two loads can share the work of one.",
  "ru.puzzle.own": "The knife edge is not in the middle",
  "ru.puzzle.own.ask":
    "The rule is held level, with the knife edge under the 30 cm mark. 100 g hangs 20 cm to the left, and 20 g hangs 20 cm to the right. What happens when it is let go?",
  "ru.puzzle.own.why":
    "The rule weighs something too. It is 120 g, and its weight acts at the 50 cm mark, 20 cm to the right. With the 20 g load that makes 140 g on the right against 100 g on the left, at the same distance.",
  "ru.puzzle.load": "Weigh an unmarked load",
  "ru.puzzle.load.ask":
    "The blue load has no slabs to count. Balance it against the orange load, and work out its mass.",
  "ru.puzzle.load.label": "The blue load's mass",
  "ru.puzzle.load.hint.balance":
    "Slide the loads until the rule lies level. You can change the orange load too.",
  "ru.puzzle.load.hint.middle":
    "Keep the knife edge under the 50 cm mark, so the rule's own weight does not turn it. Then read both distances.",
  "ru.puzzle.load.hint.all": "Blue's mass = orange's mass × orange's distance ÷ blue's distance.",
  "ru.puzzle.load.why":
    "With the knife edge in the middle, 100 g of orange {d1} cm out balances it at {d2} cm: 100 × {d1} ÷ {d2} is {g} g. A balance with two pans weighs things in the same way.",
} as const;

addMessages(words);
