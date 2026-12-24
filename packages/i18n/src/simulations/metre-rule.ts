// Balancing a metre rule: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.metre-rule.apparatus.title": "The rule, the stand and two loads",
  "sim.tour.metre-rule.apparatus.text":
    "A metre rule rests on a knife edge. Drag a load along the rule, or drag the stand under it. The red pointer shows when the rule is level.",
  "sim.tour.metre-rule.change.title": "Loads and places",
  "sim.tour.metre-rule.change.text":
    "Choose how heavy each load is and the mark it hangs from. Set a load to 0 g to take it off.",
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
    "Load × distance = load × distance leaves out the rule. That is safe only while the knife edge is under the rule's centre of gravity.",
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
  "ru.figure.label": "Balancing a metre rule on a knife edge, with an orange load and a blue load",
  "ru.figure.stand": "The stand's knife edge",
  "ru.figure.orange": "The orange load",
  "ru.figure.blue": "The blue load",
  "ru.figure.pivot": "Under the {cm} centimetre mark. {is}",
  "ru.figure.load": "At the {cm} centimetre mark. {is}",
  "ru.figure.hint": "Drag a load along the rule, or drag the stand",
  "ru.readout": "{a} g and {b} g, knife edge at {p} cm",
  "ru.said.back": "It rocks, and comes back to level: it balances.",
  "ru.said.over": "It rocks, and goes back to where it leaned: it does not balance.",
} as const;

addMessages(words);
