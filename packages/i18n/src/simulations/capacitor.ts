// The capacitor: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.capacitor.apparatus.title": "Two plates, or a whole circuit",
  "sim.tour.capacitor.apparatus.text":
    "Two metal plates face each other on a rail. Drag the right-hand one, and press the switch to join them to the supply or leave them alone. Beside them you see the charge and the field between.",
  "sim.tour.capacitor.change.title": "What it holds, and how fast it fills",
  "sim.tour.capacitor.change.text":
    "Change the plates, the gap and what is in it. Or choose Charging, to fill a capacitor through a resistor and empty it again. The formulas with your numbers are here too.",
  "sim.tour.capacitor.see.title": "More to see",
  "sim.tour.capacitor.see.text":
    "Under the stage, show or hide the field, or the moving charge. Here you can put a letter on each part.",
  "sim.tour.capacitor.time.title": "Time",
  "sim.tour.capacitor.time.text":
    "The plates fill too fast to see. The capacitor in the can takes seconds: pause it, step it, or run it faster.",
  "sim.tour.capacitor.graph.title": "The graph follows the bench",
  "sim.tour.capacitor.graph.text":
    "For the plates, it shows what they hold at each gap. While a capacitor charges, it draws the volts as they rise.",

  "cp.name": "Capacitor",
  "cp.on": "with plates to pull apart, and one to charge",
  "cp.look": "What to look at",
  "cp.look.plates": "Two plates",
  "cp.look.charging": "Charging",
  "cp.plates.question": "How can two plates store charge?",
  "cp.plates.lead":
    "Join two metal plates to a supply and charge gathers on them: plus on one, minus on the other. Each pulls on the other across the gap, and that holds them there. How much they hold for each volt is the capacitance.",
  "cp.charging.question": "Why does it fill more and more slowly?",
  "cp.charging.lead":
    "The battery pushes charge onto the capacitor through a resistor. The fuller it gets, the harder it pushes back, so less and less flows.",
  "cp.watch.plates": "pF (picofarads)",
  "cp.watch.charging": "s, the time constant",
  "cp.unit.mm": "millimetres",
  "cp.unit.cm": "centimetres",
  "cp.unit.v": "volts",
  "cp.unit.kohm": "kilohms",
  "cp.unit.uf": "microfarads",

  "cp.gap": "Between the plates, d",
  "cp.across": "Across each plate",
  "cp.volts": "Supply, V",
  "cp.volts.alone": "The switch is open, so this does nothing until you close it",
  "cp.slab": "In the gap",
  "cp.slab.air": "Air",
  "cp.slab.polythene": "Polythene",
  "cp.slab.glass": "Glass",
  "cp.slab.note": "Relative permittivity, εᵣ = {r}",
  "cp.switch.open": "Open the switch",
  "cp.switch.close": "Close the switch",
  "cp.said.joined": "The plates are joined to the supply, and take its volts.",
  "cp.said.alone": "The plates are on their own. Their charge has nowhere to go.",
  "cp.way": "Turn the switch to",
  "cp.way.charge": "Charge it",
  "cp.way.empty": "Empty it",
  "cp.ohms": "Resistor, R",
  "cp.farads": "Capacitor, C",
  "cp.emf": "Battery, V",

  "cp.run.release": "Turn the switch",
  "cp.run.hold": "Switch off, and start again",
  "cp.run.said": "The switch is turned, and charge begins to move.",
  "cp.run.end.charge": "After five time constants it is 99% full. Hardly any charge moves now.",
  "cp.run.end.empty": "After five time constants less than 1% is left.",
  "cp.time.axis": "Time (s)",
  "cp.rate.one": "Real time",
  "cp.rate.five": "5 × faster",
  "cp.rate.twenty": "20 × faster",
  "cp.time.plates": "These plates fill in far less than a thousandth of a second.",

  "cp.tool.lines": "Field",
  "cp.tool.lines.does":
    "Lines go from plus to minus. The green ones spill out past the edges, where the formula does not count them",
  "cp.tool.charge": "Moving charge",
  "cp.tool.charge.does": "Dots show how far the charge has moved. None crosses the gap",
  "cp.layer.labels": "Letters on the parts",
  "cp.part.plates": "Two round metal plates on a rail",
  "cp.part.slab": "What is between them",
  "cp.part.supply": "Supply",
  "cp.part.switch.plates": "Switch, between the supply and the plates",
  "cp.part.switch.charging": "Two-way switch: charge or empty",
  "cp.part.voltmeter": "Voltmeter that takes no charge",
  "cp.part.ammeter": "Ammeter",
  "cp.part.resistor": "Resistor",
  "cp.part.can": "Capacitor in a can",

  "cp.figure.plates":
    "Two round metal plates standing face to face on a rail with a millimetre scale, joined through a switch to a supply, with a voltmeter across them",
  "cp.figure.charging":
    "A supply, a two-way switch, a resistor, an ammeter and a capacitor in a blue can, wired in a loop on a wooden worktop, with a voltmeter across the capacitor",
  "cp.in.plates": "The plates from the side",
  "cp.in.plates.label": "The two plates from the side, not to scale: {reads}",
  "cp.in.charging": "The same circuit, as you would draw it",
  "cp.in.charging.label":
    "Circuit diagram: a {v} volt battery, a two-way switch, a {r} kilohm resistor and a capacitor of {c}",
  "cp.in.unmarked": "unknown size",
  "cp.hint.plates": "Drag the right-hand plate, or press the switch",
  "cp.hint.charging": "Press the switch to begin",

  "cp.formula.plates": "Larger plates hold more, and so do closer ones: area over distance",
  "cp.formula.charge": "The charge on each plate is what it holds for each volt, times the volts",
  "cp.formula.volts": "The charge cannot leave, so the volts are what follows",
  "cp.formula.work": "The energy stored: half, because the first charge goes on for nothing",
  "cp.formula.tau": "The time constant: a larger resistor or capacitor makes everything slower",
  "cp.formula.first": "The current as it starts, when only the resistor holds it back",
  "cp.formula.full": "The charge on it when it is full",
  "cp.formula.energy": "The energy it stores when it is full",
  "cp.row.real": "What they really hold for each volt",
  "cp.row.more": "{p}% more than the formula",
  "cp.row.field": "Field between them",
  "cp.row.after": "After {n}τ, {s} s",
  "cp.row.share": "{p}% of the battery",
  "cp.is.joined": "Joined to the supply",
  "cp.is.alone": "Charged, and left alone",
  "cp.is.charge": "Filling through the resistor",
  "cp.is.empty": "Emptying through the resistor",
  "cp.why.joined":
    "The supply keeps the volts the same. Bring the plates closer and each side's charge pulls harder on the other's, so the supply can put more on.",
  "cp.why.joined.slab":
    "Charges in the slab turn to face the plates and hide part of what is on them. The supply puts more on until the volts are right again.",
  "cp.why.alone":
    "With the switch open the charge stays as it is. Pull the plates apart and you do work against their pull. It is stored as higher volts.",
  "cp.why.alone.slab":
    "The slab's own charges turn and cancel part of the field, so the volts drop. The charge on the plates is still all there.",
  "cp.why.charge":
    "At first the capacitor is empty and the whole battery pushes through the resistor. Each bit of charge that arrives leaves less push for the next.",
  "cp.why.empty":
    "Now the capacitor is the only thing that pushes. As its charge runs out its volts fall, so it empties more and more slowly.",

  "cp.read.real": "Capacitance, edges and all",
  "cp.read.formula": "By C = εᵣε₀A ÷ d",
  "cp.read.charge": "Charge on each plate, Q",
  "cp.read.volts": "Volts between them, V",
  "cp.read.energy": "Energy stored, W",
  "cp.read.field": "Field between them, E",
  "cp.read.tau": "Time constant, τ = RC",
  "cp.read.half": "Time to half way, 0.69τ",
  "cp.read.first": "Current as it starts",
  "cp.read.full": "Charge when full",
  "cp.read.is": "The capacitor",

  "cp.graph.gap": "Gap",
  "cp.graph.gap.title": "What the plates hold",
  "cp.graph.gap.x": "Between the plates (mm)",
  "cp.graph.gap.y": "Capacitance, C (pF)",
  "cp.graph.gap.caption": "Half the gap, almost twice as much",
  "cp.graph.gap.label": "Capacitance against the gap. At {d} millimetres it is {c}.",
  "cp.graph.charge": "Charge",
  "cp.graph.charge.title": "Charge for each voltage",
  "cp.graph.charge.x": "Volts between the plates (V)",
  "cp.graph.charge.y": "Charge, Q (nC)",
  "cp.graph.charge.caption": "Its slope is the capacitance",
  "cp.graph.charge.label": "Charge against volts, a straight line. With {v} there are {q}.",
  "cp.graph.tau": "Time constant",
  "cp.graph.tau.title": "How long it takes",
  "cp.graph.tau.x": "Resistor (kΩ)",
  "cp.graph.tau.y": "Time constant, τ (s)",
  "cp.graph.tau.caption": "Twice the resistor, twice the time",
  "cp.graph.tau.label": "Time constant against resistance. With {r} kilohms it is {s} seconds.",
  "cp.track.volts": "Volts",
  "cp.track.volts.title": "Volts as it goes",
  "cp.track.volts.y": "Volts (V)",
  "cp.track.volts.capacitor": "Across the capacitor",
  "cp.track.volts.resistor": "Across the resistor",
  "cp.track.volts.charge":
    "Volts against time. Across the capacitor they rise from 0 toward {v} volts, quickly and then slowly, and across the resistor they fall as much.",
  "cp.track.volts.empty":
    "Volts against time. Across the capacitor they fall from {v} volts toward 0, quickly and then slowly.",
  "cp.track.current": "Current",
  "cp.track.current.title": "Current as it goes",
  "cp.track.current.y": "Current (µA)",
  "cp.track.current.label":
    "Current against time. It is largest as the switch is turned and dies away. It is below zero while the capacitor empties.",
  "cp.track.energy": "Energy",
  "cp.track.energy.title": "Where the energy goes",
  "cp.track.energy.y": "Energy (mJ)",
  "cp.track.energy.kept": "In the capacitor",
  "cp.track.energy.heat": "Heat in the resistor",
  "cp.track.energy.sum": "Given so far",
  "cp.track.energy.label":
    "Energy against time. While it charges, as much ends as heat in the resistor as is stored in the capacitor.",

  "cp.walk.lead":
    "The formula takes the field to stop at the plates' edges. It does not: some spills out, and the plates hold a little more than it says. Charge plates 20 cm across to 100 V at 2 mm, open the switch, and pull them apart.",
  "cp.walk.label": "Pulled apart to",
  "cp.walk.formula": "Volts by the formula",
  "cp.walk.full": "Volts between the real plates",
  "cp.walk.step": "one mark on the voltmeter's scale, 10 V",
  "cp.walk.steps": "marks on its scale",
  "cp.walk.spill": "The field spills past the edges",
  "cp.walk.spill.words":
    "At this gap the plates hold {p}% more than the formula says, so the same charge makes fewer volts.",
  "cp.walk.try": "Pull the plates apart until the voltmeter shows the formula is wrong.",
  "cp.walk.try.why":
    "Past {edge} you can see it. The formula is for a gap much smaller than the plates.",

  "cp.try.closer": "Make the gap half as wide. Guess first: how much more will the plates hold?",
  "cp.try.closer.why":
    "Almost twice as much: {from} became {to}. The charges are nearer, so each pulls harder on the other.",
  "cp.try.pull": "Open the switch, then pull the plates apart. What happens to the volts?",
  "cp.try.pull.why":
    "They climbed from {from} to {to}, with no supply at all. You did the work, pulling plus away from minus.",
  "cp.try.slab": "Put polythene or glass in the gap, and change nothing else.",
  "cp.try.slab.why.joined":
    "The supply put more charge on: {from} became {to}. The slab hides some of it, so there is room for more.",
  "cp.try.slab.why.alone":
    "The volts fell from {from} to {to}, though no charge has left. The slab cancels part of the field.",
  "cp.try.slower": "Make the capacitor take twice as long to fill by changing only the resistor.",
  "cp.try.slower.why":
    "The time constant went from {from} s to {to} s. Twice the resistance lets half as much through.",
  "cp.try.twin": "Now find another resistor and capacitor that take the same time as one you had.",
  "cp.try.twin.why":
    "Also {s} s. Only R times C matters: a small resistor with a large capacitor is as slow as the other way round.",
  "cp.try.empty": "Choose Empty it, then turn the switch. Which way does the current go now?",
  "cp.try.empty.why":
    "Back the way it came. The capacitor is now what pushes, and the battery is out of the circuit.",

  "cp.puzzle.pull": "Pull charged plates apart",
  "cp.puzzle.pull.ask":
    "The plates were charged to 200 V, and the switch is open. They are about to be moved from 4 mm to 12 mm apart. What will the volts do?",
  "cp.puzzle.pull.falls": "They fall",
  "cp.puzzle.pull.same": "They stay the same",
  "cp.puzzle.pull.rises": "They rise",
  "cp.puzzle.pull.why":
    "The charge is trapped and the plates now hold less for each volt, so the same charge needs more volts: V = Q ÷ C.",
  "cp.puzzle.battery": "Twice the battery",
  "cp.puzzle.battery.ask":
    "A 6 V battery takes 4.7 s to fill this capacitor to 63%. How long will 12 V take to fill it to 63% of 12 V?",
  "cp.puzzle.battery.longer": "Longer",
  "cp.puzzle.battery.same": "Just as long",
  "cp.puzzle.battery.shorter": "Less time",
  "cp.puzzle.battery.why":
    "Twice the volts push twice the current, but there is twice the charge to bring. The time is τ = RC, whatever the battery.",
  "cp.puzzle.unmarked": "A can with no value",
  "cp.puzzle.unmarked.ask":
    "The value has worn off this capacitor. The resistor is 10 kΩ and the battery 10 V. Find the capacitor's size.",
  "cp.puzzle.unmarked.label": "Its capacitance, C",
  "cp.puzzle.unmarked.hint.tau":
    "The time constant is τ = RC. After one of them the capacitor is 63% full.",
  "cp.puzzle.unmarked.hint.stop":
    "Turn the switch and pause when the voltmeter shows 6.3 V. Step a little either way, and read the time.",
  "cp.puzzle.unmarked.hint.all":
    "With 10 kΩ, the capacitance in µF is the time in seconds to 6.32 V, times 100.",
  "cp.puzzle.unmarked.why":
    "It reached 63% after {s} s, and C = τ ÷ R gives {c} µF. Many real meters find a capacitor this way.",

  "cp.plates.why":
    "Plus charge on one plate pulls minus charge onto the other, and the pull across the gap keeps both there. The capacitance, C = Q ÷ V, says how much charge there is for each volt. It grows with the area that faces across, and falls as the gap widens: C = εᵣε₀A ÷ d. A slab of glass or plastic multiplies it by its relative permittivity, εᵣ, because charges in the slab turn and cancel part of the field. The energy stored is W = ½QV.",
  "cp.charging.why":
    "The battery's volts are shared between the resistor and the capacitor. At first the capacitor has none, so the current is V ÷ R. As charge gathers, its volts rise, the resistor's fall and the current falls with them. That gives V(1 − e^(−t/RC)) as it fills and Ve^(−t/RC) as it empties. After one time constant, τ = RC, it is 63% done, and after five, 99%. Half of the energy the battery gives always ends as heat in the resistor, whatever its size.",
} as const;

addMessages(words);
