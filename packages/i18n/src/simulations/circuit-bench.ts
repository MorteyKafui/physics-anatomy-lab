// The circuit bench: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.circuit-bench.apparatus.title": "The board and the diagram",
  "sim.tour.circuit-bench.apparatus.text":
    "A white board with brass posts. Each part bridges the gap from one post to the next. Beside it is the same circuit as you would draw it. Press a gap in either one. On the board, the arrow keys go from gap to gap.",
  "sim.tour.circuit-bench.change.title": "The part you pick",
  "sim.tour.circuit-bench.change.text":
    "Press a part on the board to see its current, its volts and its power, to change it, or to take it off. Under that are ready-made circuits to start from.",
  "sim.tour.circuit-bench.see.title": "More to see",
  "sim.tour.circuit-bench.see.text":
    "Under the diagram, show the moving charge, bring a voltmeter, or show the volts at each post. Here you can put a letter on each part, or show the charge as electrons.",
  "sim.tour.circuit-bench.time.title": "Pause the charge",
  "sim.tour.circuit-bench.time.text":
    "Pause the dots to look closely. They go faster where the current is larger.",
  "sim.tour.circuit-bench.graph.title": "Current and volts",
  "sim.tour.circuit-bench.graph.text":
    "The line is the current through the lamp or resistor you picked, for each voltage across it. The red point is where it is now.",

  "cb.name": "Circuit bench",
  "cb.on": "on a board of brass posts",
  "cb.question": "What makes a circuit work?",
  "cb.lead":
    "A cell can only push charge round a complete loop. Join the parts, right or wrong, and see what really happens.",
  "cb.watch": "{unit} from the battery",
  "cb.unit.ohms": "ohms",
  "cb.unit.kiloohms": "kilohms",

  "cb.part.cell": "Cell",
  "cb.part.cell.does": "Pushes with 1.5 V. The brass end is its plus",
  "cb.part.link": "Wire",
  "cb.part.link.does": "Joins two posts with almost no resistance",
  "cb.part.lamp": "Lamp",
  "cb.part.lamp.does": "Marked 6 V, 60 mA",
  "cb.part.switch": "Switch",
  "cb.part.switch.does": "Opens and closes a gap",
  "cb.part.resistor": "Resistor",
  "cb.part.resistor.does": "Holds the current back. Choose its value",
  "cb.part.variable": "Variable resistor",
  "cb.part.variable.does": "Turn its knob from 0 to 200 Ω",
  "cb.part.ammeter": "Ammeter",
  "cb.part.ammeter.does": "Reads the current that goes through it",
  "cb.part.fuse": "Fuse",
  "cb.part.fuse.does": "Its thin wire melts above 0.5 A",
  "cb.part.test": "Test clips",
  "cb.part.test.does": "Hold a coin or a strip of plastic, to see if it conducts",
  "cb.part.voltmeter": "Voltmeter",
  "cb.part.voltmeter.does":
    "Goes across the part you press. Drag its two ends to any posts in the diagram",

  "cb.picked": "The part you picked",
  "cb.picked.current": "Current",
  "cb.picked.volts": "Volts across",
  "cb.picked.power": "Power",
  "cb.about.cell": "Inside it, {r} Ω",
  "cb.about.lamp": "Marked 6 V, 60 mA",
  "cb.about.fuse": "Marked {a} A",
  "cb.about.melted": "Melted",
  "cb.about.unmarked": "Not marked",
  "cb.turn": "Turn it round",
  "cb.mend": "Fit a new one",
  "cb.off": "Take it off",
  "cb.switch.open": "Open the switch",
  "cb.switch.close": "Close the switch",
  "cb.undo": "Undo",
  "cb.undo.does": "Brings back the board as it was before the last change",
  "cb.clear": "Clear",
  "cb.clear.does": "Puts every part back in the box. Undo brings them back",

  "cb.ohms": "Its resistance",
  "cb.ohms.presets": "Common values, in ohms",
  "cb.ohms.note": "Its coloured bands give this value",
  "cb.ohms.both": "Both resistors change together here, so they always share the volts equally",
  "cb.knob": "Its resistance",
  "cb.holds": "Between the clips",
  "cb.holds.coin": "Copper coin",
  "cb.holds.plastic": "Plastic strip",
  "cb.holds.coin.short": "coin",
  "cb.holds.plastic.short": "plastic",
  "cb.meter": "Kind of voltmeter",
  "cb.meter.digital": "Digital, 10 MΩ",
  "cb.meter.needle": "Needle, 10 kΩ",
  "cb.meter.digital.note": "It takes almost no current, so it hardly changes the circuit",
  "cb.meter.needle.note":
    "Its needle needs some current to move, and it takes that from the circuit",

  "cb.starts": "Start from a circuit",
  "cb.start.one": "One lamp",
  "cb.start.series": "Two in series",
  "cb.start.parallel": "Two in parallel",
  "cb.start.share": "Sharing the volts",
  "cb.start.short": "A short circuit",
  "cb.start.wrong": "Ammeter in the wrong place",

  "cb.tool.charge": "Moving charge",
  "cb.tool.charge.does": "Dots go the way the current is drawn, from plus to minus",
  "cb.tool.posts": "Volts at posts",
  "cb.tool.posts.does": "How far each post is above the battery's minus",
  "cb.layer.electrons": "Show the charge as electrons, which go from minus to plus",
  "cb.layer.labels": "Letters on the parts",

  "cb.figure.label":
    "A white circuit board on a wooden worktop, with four rows of five brass posts, and a voltmeter beside it. The arrow keys go from gap to gap, Enter puts down or picks a part, and Delete takes one off.",
  "cb.gap.across": "row {b}, between posts {a} and the next",
  "cb.gap.down": "from post {a} of row {b} to the row in front",
  "cb.gap.part": "{part}, {where}, {i}",
  "cb.gap.empty": "Empty gap, {where}",
  "cb.diagram.title": "The same circuit, as you would draw it",
  "cb.diagram.label": "Circuit diagram: {parts}",
  "cb.diagram.none": "Circuit diagram: nothing is on the board",

  "cb.said.put": "{part} on the board.",
  "cb.said.out": "Back in the box.",
  "cb.said.clear": "The board is empty.",
  "cb.said.first": "Press a part in the box first, then this gap.",
  "cb.said.noCells": "The box has six cells, and they are all on the board.",
  "cb.said.melted": "The fuse melted at {i}.",
  "cb.said.open": "The switch is open, and all the charge has stopped.",
  "cb.said.openStill": "The switch is open. Charge still goes round another way.",
  "cb.said.closed": "The switch is closed.",
  "cb.said.closedStill": "The switch is closed, but there is no complete loop yet.",

  "cb.hint.hold": "Press a gap between two posts to put the {part} there",
  "cb.hint.melted": "The fuse melted at {i}. Press it to fit a new one",
  "cb.hint.empty": "Press a part in the box, then a gap between two posts",
  "cb.hint.noCell": "Nothing pushes yet. Put a cell on the board",
  "cb.hint.short": "Short circuit: {i}. The cells are getting hot",
  "cb.hint.flows": "Press a part to read it, or the switch to open it",
  "cb.hint.switch": "The switch is open, so nothing flows",
  "cb.hint.plastic": "Plastic does not conduct, so the loop is broken",
  "cb.hint.blown": "The fuse has melted. Press it to fit a new one",
  "cb.hint.noLoop": "No complete loop from the battery's plus to its minus",
  "cb.state.empty": "An empty board",
  "cb.state.noCell": "No cell",
  "cb.state.short": "A short circuit",
  "cb.state.flows": "Charge is flowing",
  "cb.state.switch": "A switch is open",
  "cb.state.plastic": "Plastic is in the way",
  "cb.state.blown": "A fuse has melted",
  "cb.state.noLoop": "No complete loop",

  "cb.is.nothing": "Nothing flows",
  "cb.is.empty": "Put a cell, some wires and a lamp on the board, and join them into a loop.",
  "cb.is.noCell": "Wires, lamps and resistors do not push. Only a cell does.",
  "cb.is.switch":
    "The gap at the switch breaks the loop. The charge stops everywhere at once, not only at the gap.",
  "cb.is.plastic": "Nothing in plastic is free to move, so it carries no charge.",
  "cb.is.blown": "The fuse's wire has melted, and left a gap in the loop.",
  "cb.is.noLoop":
    "Charge has to come back to where it started. Follow the parts with a finger from a cell's plus, and find where the way round stops.",
  "cb.is.loop": "One loop, one current",
  "cb.is.loop.why":
    "There is only one way round, so the current is the same in every part. Nothing uses it up.",
  "cb.is.split": "The current splits and joins again",
  "cb.is.split.why":
    "Charge is not used up. What comes into a post is what goes out of it. More of it takes the easier way.",
  "cb.is.short": "A short circuit",
  "cb.is.short.why":
    "There is a way round with almost no resistance. Little but the cells' own resistance holds the current back, and the cells get hot.",
  "cb.formula.nothing":
    "With no complete loop, no charge can go round, however hard the cells push.",
  "cb.formula.short":
    "The push of the cells, shared by their own resistance and the little there is outside them",
  "cb.formula.whole": "The push of all the cells, shared by their own resistance and the rest",
  "cb.formula.ohm": "The volts across this part are the current through it times its resistance",
  "cb.formula.power": "The energy it takes each second is its current times its volts",
  "cb.formula.cell": "What this cell gives is its push, less what is lost inside it",
  "cb.formula.pushed":
    "The other cells push current backwards through this one, so its volts are above its own push",
  "cb.formula.join": "All the current that comes into a post goes out of it again",
  "cb.formula.main": "The current is the charge that goes by each second",
  "cb.row.lamp": "Lamp {n}",
  "cb.row.oneLamp": "The lamp",
  "cb.row.light": "{light}% as bright as at 6 V",

  "cb.read.main": "Current from the battery",
  "cb.read.lit": "Lamps lit",
  "cb.read.meter": "Voltmeter",
  "cb.read.part": "Part picked",
  "cb.read.amps": "Current through it, I",
  "cb.read.volts": "Volts across it, V",
  "cb.read.ohms": "Its resistance, V ÷ I",
  "cb.read.power": "Its power, P = IV",
  "cb.read.is": "The circuit",
  "cb.read.none": "none",

  "cb.current.name": "Current",
  "cb.current.title": "The part you picked",
  "cb.current.x": "Volts across it, V (V)",
  "cb.current.y": "Current, I (mA)",
  "cb.current.pick": "Pick a lamp or a resistor",
  "cb.current.lamp": "The line bends: hotter, the filament resists more",
  "cb.current.straight": "A straight line: twice the volts, twice the current",
  "cb.current.label":
    "Current against volts for the part you picked. It has {v} volts across it and carries {i}.",
  "cb.share.name": "Voltmeter's share",
  "cb.share.title": "Two equal resistors",
  "cb.share.x": "Each resistor (kΩ)",
  "cb.share.y": "Voltmeter reads (V)",
  "cb.share.caption": "Half of 6 V is 3 V. The meter changes that",
  "cb.share.label":
    "The voltmeter's reading against the size of each resistor. At {r} kilohms it reads {v} volts.",

  "cb.walk.lead":
    "The formula says two equal resistors on 6 V have 3 V each, whatever their size. It takes for granted that the voltmeter carries no current. One with a needle does.",
  "cb.walk.label": "Each of the two resistors",
  "cb.walk.formula": "Half of the battery's 6 V",
  "cb.walk.full": "What the needle voltmeter reads",
  "cb.walk.step": "one mark on the needle voltmeter's scale, 0.1 V",
  "cb.walk.steps": "marks on its scale",
  "cb.walk.meter": "The voltmeter carries current too",
  "cb.walk.meter.words":
    "The meter takes {ma} mA beside the resistor's own {own} mA, so together they resist less than the resistor alone.",
  "cb.walk.cells": "The cells have resistance of their own",
  "cb.walk.cells.words": "Inside the cells, {v} V of each resistor's half is lost.",
  "cb.walk.try":
    "Make the two resistors bigger until the needle voltmeter is wrong by a mark you can see.",
  "cb.walk.try.why":
    "Above {edge} the meter's own 10 kΩ matters. Use a voltmeter that resists far more than what it is across.",

  "cb.try.open": "Open the switch. Does the charge stop at the switch, or everywhere?",
  "cb.try.open.why":
    "Everywhere at once. There is one loop, and the current is the same all round it.",
  "cb.try.two": "Close the switch, and add a second lamp that shines as brightly as the first.",
  "cb.try.two.why":
    "Side by side, each lamp has all the battery's volts: {v} V. The battery now gives twice as much, {i}.",
  "cb.try.short":
    "Give the charge an easy way round: join the battery's two ends with wires alone.",
  "cb.try.short.why":
    "{i}. Nearly all of it takes the easy way, and the lamp goes out. Real wires and cells get dangerously hot.",
  "cb.try.fuse":
    "Now protect the battery: put a fuse in place of a wire beside it, and short it again.",
  "cb.try.fuse.why":
    "Its thin wire melted at {i}, before anything else could get too hot. A fuse in your home does the same.",
  "cb.try.back":
    "Build a working loop of three or four cells again, then turn one of the cells round. How bright is the lamp?",
  "cb.try.back.why":
    "The cell that is turned round pushes against the others. It takes away its own 1.5 V, and cancels one more cell.",

  "cb.puzzle.used": "Is current used up in a lamp?",
  "cb.puzzle.used.ask":
    "There is an ammeter on each side of the lamp. When the switch closes, which one will read more?",
  "cb.puzzle.used.before": "The one before the lamp",
  "cb.puzzle.used.same": "Both the same",
  "cb.puzzle.used.after": "The one after the lamp",
  "cb.puzzle.used.why":
    "The lamp uses up energy, not charge. As much charge comes out of it as goes in, so both ammeters read the same.",
  "cb.puzzle.across": "A wire across one lamp",
  "cb.puzzle.across.ask":
    "Two lamps are in one loop. A wire is about to join the two ends of the first lamp. What will the lamps do?",
  "cb.puzzle.across.none": "Nothing changes",
  "cb.puzzle.across.both": "Both go out",
  "cb.puzzle.across.one": "The first goes out, the second gets brighter",
  "cb.puzzle.across.why":
    "The charge takes the wire and passes the first lamp by. The second lamp now has all of the battery's volts.",
  "cb.puzzle.unmarked": "A resistor with no marks",
  "cb.puzzle.unmarked.ask":
    "The resistor on the board has no coloured bands. Use the meters to find its resistance.",
  "cb.puzzle.unmarked.label": "Its resistance, R",
  "cb.puzzle.unmarked.hint.meters":
    "You need two readings: the current through it, and the volts across it. The ammeter is already in the loop.",
  "cb.puzzle.unmarked.hint.across":
    "Press the resistor, then Voltmeter under the diagram. Its two ends go on the resistor's two ends.",
  "cb.puzzle.unmarked.hint.all":
    "Divide the volts by the current in amperes. 1000 mA is 1 A, so 125 mA is 0.125 A.",
  "cb.puzzle.unmarked.why":
    "R = V ÷ I gives {r} Ω. The two meters together measure any resistor without its marks.",

  "cb.why":
    "A cell pushes charge, and charge can only go round a complete loop. In one loop the current is the same everywhere, and the parts share the cells' volts: V = IR for each. Where the way splits, the currents in the branches add up to the current that came in, and each branch has the same volts across it. With almost no resistance in the way there is a short circuit, and only the cells' own resistance limits the current: I = E ÷ r. An ammeter goes in the loop and resists very little. A voltmeter goes across a part and resists a lot.",
  "cb.time.slowed":
    "Real electrons drift slower than a snail. These dots show which way the current goes, and where it is larger.",
} as const;

addMessages(words);
