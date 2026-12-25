// The electric field: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.electric-field.apparatus.title": "The bench and its map",
  "sim.tour.electric-field.apparatus.text":
    "Charged metal spheres stand on rods that let no charge through. Beside the bench is a map of it from above, with the field drawn in. Drag a sphere or the small brass probe, on the bench or on the map. The arrow keys move the one you pick on the map.",
  "sim.tour.electric-field.change.title": "Spheres or plates",
  "sim.tour.electric-field.change.text":
    "Choose charged spheres or two charged plates. Give each sphere its charge, or set the volts across the plates. What happens, and its formulas with your numbers, are here too.",
  "sim.tour.electric-field.see.title": "More to see",
  "sim.tour.electric-field.see.text":
    "Under the map, draw the field's lines, or the places with equal volts. Here you can show the charge on the metal, what each sphere alone would do, and how hard the spheres push each other.",
  "sim.tour.electric-field.time.title": "Nothing here takes time",
  "sim.tour.electric-field.time.text":
    "The charge settles in far less than a millionth of a second, so there is nothing to slow down.",
  "sim.tour.electric-field.graph.title": "Along a line through the probe",
  "sim.tour.electric-field.graph.text":
    "The graph shows how strong the field is from left to right through the probe. The other graph shows the volts. The red point is the probe.",

  "ef.name": "Electric field",
  "ef.on": "round charged spheres and between charged plates",
  "ef.spheres.question": "How does a charge push without touching?",
  "ef.spheres.lead":
    "A charged sphere changes the space all round it. Put another charge anywhere there and it is pushed or pulled. The arrow at the probe shows which way, and how hard.",
  "ef.plates.question": "Where is the push the same everywhere?",
  "ef.plates.lead":
    "Two metal plates, one positive and one negative, make a field between them that hardly changes from place to place. Move the probe about and see. Then try the edges.",
  "ef.watch": "kV/m at the probe",
  "ef.unit.nc": "nanocoulombs",
  "ef.unit.cm": "centimetres",
  "ef.unit.cmShort": "cm",
  "ef.unit.volts": "volts",
  "ef.unit.spheres": "spheres",

  "ef.look": "What is charged",
  "ef.look.spheres": "Spheres",
  "ef.look.plates": "Two plates",
  "ef.count": "Spheres on the bench",
  "ef.q0": "Charge on A",
  "ef.q1": "Charge on B",
  "ef.q2": "Charge on C",
  "ef.apart": "From A to B, middle to middle",
  "ef.px": "Probe, left to right",
  "ef.py": "Probe, near to far",
  "ef.gap": "Between the plates, d",
  "ef.volts": "Volts across them, V",
  "ef.swap": "Swap plus and minus",
  "ef.swap.said": "Every charge has changed its sign, so every arrow has turned round.",
  "ef.middle": "Put the probe in the middle",

  "ef.cases": "Arrangements",
  "ef.case.plus": "One positive",
  "ef.case.minus": "One negative",
  "ef.case.opposite": "Opposite charges",
  "ef.case.alike": "Charges alike",
  "ef.case.unequal": "One larger",
  "ef.case.three": "Three spheres",

  "ef.tool.lines": "Field lines",
  "ef.tool.lines.does": "Each line goes the way a positive charge would be pushed",
  "ef.tool.volts": "Equal volts",
  "ef.tool.volts.does":
    "Green lines join places with equal volts. The yellow one goes through the probe",
  "ef.layer.marks": "Charge on the metal",
  "ef.layer.parts": "What each sphere alone would do at the probe",
  "ef.layer.pushes": "How hard the spheres push each other",
  "ef.layer.labels": "Letters on the parts",
  "ef.part.spheres": "Metal spheres, 4 cm across, on plastic rods",
  "ef.part.plates": "Metal plates, 20 cm long, on plastic feet",
  "ef.part.probe": "Probe: reads the field and the volts at its tip",
  "ef.part.supply": "High-voltage supply, for the plates",
  "ef.supply.off": "off",

  "ef.figure.label":
    "A worktop with a sheet of squared paper, a small brass probe on a stand and a high-voltage supply. {what}.",
  "ef.label.spheres": "On the paper: {list}",
  "ef.label.sphere": "sphere {name} with {q} nanocoulombs",
  "ef.label.plates": "Two metal plates {d} centimetres apart with {v} volts across them",
  "ef.map.title": "From above, with the field",
  "ef.map.label": "Map of the field. {what}. At the probe: {reads}",
  "ef.map.probe": "Probe",
  "ef.map.sphere": "Sphere {name}, {q} nanocoulombs",
  "ef.map.unmarked": "Sphere {name}, charge not marked",
  "ef.hint": "Drag a sphere or the probe",
  "ef.hint.plates": "Drag the probe",

  "ef.formula.one": "What sphere {name} would do here if it were alone: less, the farther you go",
  "ef.formula.volts": "The volts at the probe: the energy each unit of charge has there",
  "ef.formula.none": "With no charge on any sphere there is no field anywhere",
  "ef.formula.coulomb": "How hard two small charges push or pull each other (Coulomb's law)",
  "ef.formula.plates": "The field between the plates is the volts shared over the distance",
  "ef.formula.force": "How hard a charge of 1 nC at the probe would be pushed",
  "ef.row.field": "Field at the probe",
  "ef.row.real": "Field at the probe, really",
  "ef.row.arrows": "the arrows added",
  "ef.row.same": "as the formula says",
  "ef.row.share": "{p}% of the formula's",
  "ef.row.volts": "Volts at the probe",
  "ef.row.force": "Push on 1 nC there",
  "ef.row.push": "Push between A and B",
  "ef.row.apart": "apart",
  "ef.row.together": "together",

  "ef.is.plus": "One positive sphere",
  "ef.is.minus": "One negative sphere",
  "ef.is.opposite": "Opposite charges",
  "ef.is.alike": "Charges alike",
  "ef.is.unequal": "One charge larger",
  "ef.is.three": "Three spheres",
  "ef.is.none": "A sphere without charge",
  "ef.is.between": "Between the plates",
  "ef.is.outside": "Past the edge",
  "ef.why.plus":
    "The lines go straight out. They spread over a larger and larger sphere as they go, so the field falls as the square of the distance.",
  "ef.why.minus":
    "The lines come straight in: a positive charge would be pulled to the sphere. It is as strong as round a positive sphere, but the other way.",
  "ef.why.opposite":
    "Lines leave the positive sphere and end on the negative one. Between them both push the same way, so the field is strong there.",
  "ef.why.alike":
    "The lines bend away from each other. Between equal charges there is a place where the two pushes cancel.",
  "ef.why.unequal":
    "More lines belong to the larger charge. Where the two cancel or meet is nearer the smaller one.",
  "ef.why.three":
    "Each sphere pushes almost as if the others were not there, and the pushes add as arrows. The charge in the metal moves a little, so the sum is not quite exact.",
  "ef.why.none":
    "A sphere with no charge of its own still changes the field near another: the charge in its metal moves.",
  "ef.why.pulled":
    "The large charge pushes some of the small one's charge to its far side and leaves the opposite charge nearer. The pull on what is near now beats the push.",
  "ef.why.between":
    "Every line goes straight across from plate to plate, evenly spaced, so the push is the same everywhere between them.",
  "ef.why.outside":
    "Past the edge the lines bulge out and spread, so the field is weaker. The formula is only for the space between the plates.",

  "ef.read.field": "Field at the probe, E",
  "ef.read.formula": "By the simple formula",
  "ef.read.volts": "Volts at the probe, V",
  "ef.read.way": "Which way, from the right",
  "ef.read.force": "Push on 1 nC there, F = qE",
  "ef.read.push": "Force between A and B",
  "ef.read.coulomb": "By Coulomb's law",
  "ef.read.is": "The arrangement",
  "ef.read.none": "none",

  "ef.graph.field": "Field",
  "ef.graph.field.title": "Along a line through the probe",
  "ef.graph.x": "From the middle, left to right (cm)",
  "ef.graph.field.y": "Field, E (kV/m)",
  "ef.graph.field.spheres": "Inside the metal there is no field",
  "ef.graph.field.plates": "Flat between the plates",
  "ef.graph.field.label":
    "Field strength along a line through the probe. {x} centimetres from the middle it is {e}.",
  "ef.graph.volts": "Volts",
  "ef.graph.volts.title": "Volts along the same line",
  "ef.graph.volts.y": "Volts, V (kV)",
  "ef.graph.volts.caption": "The steeper it is, the stronger the field",
  "ef.graph.volts.label":
    "Volts along a line through the probe. {x} centimetres from the middle they are {v}.",

  "ef.walk.lead":
    "Coulomb's law treats each sphere as a point, with its charge at the middle. Far apart that is right. Metal lets charge move, so close together it is not.",
  "ef.walk.label": "Between two spheres of +5 and −5 nC",
  "ef.walk.formula": "Pull by Coulomb's law",
  "ef.walk.full": "Pull between the real spheres",
  "ef.walk.step": "the smallest step of a 0.1 mg balance, 1 µN",
  "ef.walk.steps": "steps of the balance",
  "ef.walk.moves": "The charge moves over the metal",
  "ef.walk.moves.words":
    "With {cm} cm of air between them, opposite charges gather on the sides that face each other. Nearer means stronger: {more}% more pull than two points.",
  "ef.walk.try": "Bring the two spheres together until a balance could tell them from two points.",
  "ef.walk.try.why":
    "Below {edge} between their middles the moved charge matters. Coulomb used small spheres, far apart, for this reason.",

  "ef.try.far": "Move the probe twice as far from the middle of the sphere. Guess the field first.",
  "ef.try.far.why":
    "Not half, but a quarter: {from} became {to}. Twice as far, the lines are spread over four times the area.",
  "ef.try.nothing":
    "Put two charges alike on the bench, and find the place between them where the field is nothing.",
  "ef.try.nothing.why":
    "There the two pushes are equal and opposite, so a charge would feel nothing. Move a little and one of them wins.",
  "ef.try.zero":
    "With opposite charges, find a place with 0 V where the field is still strong. Show Equal volts to help.",
  "ef.try.zero.why":
    "The volts of + and − cancel here, but both push the same way: {e}. The field is how fast the volts change, not how many there are.",
  "ef.try.pulled":
    "Charges alike push apart. Can you make two of them pull together? Try a large one and a small one, very close.",
  "ef.try.pulled.why":
    "{a} and {b} nC pull together with {f}. The large charge has pushed the small one's charge round to its far side.",
  "ef.try.same":
    "Move the probe at least 2 cm, and keep it between the plates. What does the field do?",
  "ef.try.same.why":
    "Nothing: it is still {e}. The lines are evenly spaced, so the push is the same.",
  "ef.try.closer": "Keep the volts the same, and halve the distance between the plates.",
  "ef.try.closer.why":
    "The field doubled, from {from} to {to}. The same volts are shared over half the distance.",
  "ef.try.edge": "Take the probe out past the edge of the plates, to where the field is weak.",
  "ef.try.edge.why":
    "Here it is {e}, where V ÷ d says {even}. The lines bulge at the edges, and the formula stops there.",

  "ef.puzzle.unmarked": "A sphere with no mark",
  "ef.puzzle.unmarked.ask":
    "The sphere has a positive charge, but nobody wrote down how much. Use the probe to find it.",
  "ef.puzzle.unmarked.label": "Its charge, Q",
  "ef.puzzle.unmarked.hint.read":
    "You need two things: how strong the field is at the probe, and how far the probe is from the middle of the sphere.",
  "ef.puzzle.unmarked.hint.formula": "E = kQ ÷ r², so Q = E × r² ÷ k. Here k is 8.99 × 10⁹.",
  "ef.puzzle.unmarked.hint.all":
    "With E in kV/m and the distance r in centimetres, the charge in nC is E × r² ÷ 90.",
  "ef.puzzle.unmarked.why":
    "Q = E × r² ÷ k gives {q} nC. The field tells you the charge without touching it.",
  "ef.puzzle.nowhere": "Where do they cancel?",
  "ef.puzzle.nowhere.ask":
    "Two spheres have +8 and +2 nC. Somewhere on the line between them the field is nothing. Where?",
  "ef.puzzle.nowhere.middle": "Halfway between them",
  "ef.puzzle.nowhere.large": "Nearer the +8 nC sphere",
  "ef.puzzle.nowhere.small": "Nearer the +2 nC sphere",
  "ef.puzzle.nowhere.why":
    "Four times the charge pushes as hard from twice as far, so the place is twice as far from the +8 as from the +2.",
  "ef.puzzle.closer": "Plates pushed together",
  "ef.puzzle.closer.ask":
    "The plates are 12 cm apart. They are about to be moved to 6 cm, with the supply left at 2000 V. What will the field between them do?",
  "ef.puzzle.closer.half": "It halves",
  "ef.puzzle.closer.same": "It stays the same",
  "ef.puzzle.closer.twice": "It doubles",
  "ef.puzzle.closer.why":
    "E = V ÷ d. The same 2000 V is now shared over half the distance, so each centimetre has twice as many.",

  "ef.spheres.why":
    "Every charge has a field round it: at each place, a push for each unit of charge put there, E = F ÷ q. Round one sphere it is E = kQ ÷ r², and with more spheres the arrows add. The lines show its way, and are close together where it is strong. The volts, V = kQ ÷ r for one sphere, are the energy each unit of charge has at a place. They simply add, and the field points from high volts to low, at right angles to every line of equal volts.",
  "ef.plates.why":
    "The charge on two large plates spreads evenly over the faces that look at each other. Its lines go straight across, so the field is the same everywhere between them: E = V ÷ d. A charge that crosses gains the same energy whichever way it goes, qV. Near the edges the lines bulge outward, and the formula no longer holds.",
  "ef.time": "The charge settles too fast to see, so nothing here takes time.",
} as const;

addMessages(words);
