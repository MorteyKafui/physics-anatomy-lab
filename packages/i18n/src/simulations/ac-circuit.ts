// The A.C. circuit: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.ac-circuit.apparatus.title": "A supply that keeps turning round",
  "sim.tour.ac-circuit.apparatus.text":
    "The supply pushes one way and then the other, many times a second. Drag its dial to change how often. The ammeter shows the current, and the oscilloscope draws the supply in blue and the resistor in yellow.",
  "sim.tour.ac-circuit.change.title": "Frequency, and what is in the circuit",
  "sim.tour.ac-circuit.change.text":
    "Tune the frequency, take out the coil or the capacitor, and change the size of each. The formulas with your numbers are under them.",
  "sim.tour.ac-circuit.see.title": "More to see",
  "sim.tour.ac-circuit.see.text":
    "Show or hide the moving charge under the stage. Here you can put a letter on each part.",
  "sim.tour.ac-circuit.time.title": "Slowed down to watch",
  "sim.tour.ac-circuit.time.text":
    "At its real speed this is far too fast to see, so it is shown 500 or 100 times slower.",
  "sim.tour.ac-circuit.graph.title": "The peak, and the waves",
  "sim.tour.ac-circuit.graph.text":
    "One set of graphs draws the p.d.s as they go. The other shows the current at every frequency, with your circuit as the red point.",

  "ac.name": "A.C. circuit",
  "ac.on": "tuned like a radio",
  "ac.question": "How does a radio pick out one station?",
  "ac.lead":
    "A coil holds back quick changes, and a capacitor holds back slow ones. Put both in one circuit and there is a frequency between where they cancel. There the current is suddenly large.",
  "ac.watch": "mA through the circuit",
  "ac.unit.hz": "hertz",
  "ac.unit.ohm": "ohms",
  "ac.unit.mh": "millihenries",
  "ac.unit.uf": "microfarads",
  "ac.unit.v": "volts",
  "ac.time.axis": "Time (ms)",
  "ac.time.note": "It is far too fast to see at its real speed.",
  "ac.rate.slow": "500× slower",
  "ac.rate.less": "100× slower",

  "ac.hertz": "Frequency of the supply, f",
  "ac.parts": "In the circuit",
  "ac.parts.resistor": "Resistor only",
  "ac.parts.coil": "Resistor and coil",
  "ac.parts.capacitor": "Resistor and capacitor",
  "ac.parts.all": "All three",
  "ac.ohms": "Resistor, R",
  "ac.henries": "Coil, L",
  "ac.henries.note": "Its own wire has {r} Ω of resistance",
  "ac.farads": "Capacitor, C",
  "ac.volts": "Supply, V",
  "ac.volts.note": "What a meter reads (r.m.s.). It goes up to {p} V each way",
  "ac.run.release": "Let it run",
  "ac.run.hold": "Back to the start",
  "ac.run.said": "The current goes one way, then the other.",
  "ac.hint": "Drag the dial on the supply to tune it",

  "ac.tool.charge": "Moving charge",
  "ac.tool.charge.does": "The charge in the wires, going to and fro",
  "ac.layer.labels": "Letters on the parts",
  "ac.part.supply": "Supply, with a dial for the frequency",
  "ac.part.resistor": "Resistor",
  "ac.part.coil": "Coil of copper wire",
  "ac.part.can": "Capacitor",
  "ac.part.ammeter": "Ammeter for alternating current",
  "ac.part.scope": "Oscilloscope: 2 ms and 5 V to a square",
  "ac.figure.label":
    "An alternating supply at {f} Hz joined to a resistor and the other parts in a row, with an ammeter that shows {i} and an oscilloscope with two waves. The current is {step}",
  "ac.in.title": "Charge and p.d., far slower than they are",
  "ac.in.supply": "Supply",
  "ac.in.resistor": "Resistor, in step with the current",
  "ac.in.coil": "Coil",
  "ac.in.capacitor": "Capacitor",
  "ac.in.slow": "How high each arrow's tip stands is its p.d. now",
  "ac.in.label":
    "The circuit with charge moving to and fro in it, and the p.d.s as arrows that turn once each cycle. The current is {step}. End to end, the arrows of the parts make the arrow of the supply.",

  "ac.formula.all": "What the coil holds back, less what the capacitor holds back",
  "ac.formula.coil": "How much the coil holds back: more at a higher frequency",
  "ac.formula.capacitor":
    "How much the capacitor holds back: less at a higher frequency. The minus sign says it is a capacitor",
  "ac.formula.resistor": "With no coil and no capacitor there is no reactance",
  "ac.formula.impedance": "Resistance and reactance together, as the two sides of a right angle",
  "ac.formula.impedance.own":
    "Resistance and reactance together, as the two sides of a right angle. R is {r} Ω and the coil's own {own} Ω",
  "ac.formula.current": "Ohm's law, with the impedance in place of the resistance",
  "ac.row.current": "Current on the meter",
  "ac.row.peak": "Current at its highest",
  "ac.row.peak.change": "√2 times",
  "ac.row.step": "The current is",
  "ac.step.with": "in step with the supply",
  "ac.step.after": "{d}° behind the supply",
  "ac.step.before": "{d}° ahead of the supply",
  "ac.is.with": "The current is in step",
  "ac.is.after": "The current is late",
  "ac.is.before": "The current is early",
  "ac.why.resistor":
    "A resistor holds back every frequency alike, and its current follows the p.d. at once.",
  "ac.why.coil":
    "A coil acts against any change in its current. The current is always catching up, so it comes late. The quicker the changes, the less gets through.",
  "ac.why.capacitor":
    "Charge has to flow onto the plates before there is a p.d. between them, so the current comes early. The quicker it turns round, the less the plates fill up, and the more gets through.",
  "ac.why.all.before":
    "Below the peak the capacitor holds back more than the coil, so it decides: the current comes early.",
  "ac.why.all.after":
    "Above the peak the coil holds back more than the capacitor, so it decides: the current comes late.",
  "ac.why.all.with":
    "The coil and the capacitor want opposite things, and here they cancel. Only resistance is left. This is resonance.",

  "ac.read.current": "Current, I",
  "ac.read.impedance": "Impedance, Z",
  "ac.read.coil": "Coil's reactance, 2πfL",
  "ac.read.capacitor": "Capacitor's reactance, 1 ÷ 2πfC",
  "ac.read.volts.resistor": "P.d. across the resistor",
  "ac.read.volts.coil": "P.d. across the coil",
  "ac.read.volts.capacitor": "P.d. across the capacitor",
  "ac.read.tuned": "Resonance, 1 ÷ 2π√(LC)",
  "ac.read.tuned.none": "needs both",
  "ac.read.step": "The current is",

  "ac.graph.x": "Frequency, f (Hz)",
  "ac.graph.current": "Current",
  "ac.graph.current.title": "Current at each frequency",
  "ac.graph.current.y": "Current (mA)",
  "ac.graph.current.resistor": "Flat: a resistor treats every frequency alike",
  "ac.graph.current.coil": "A coil lets low frequencies through",
  "ac.graph.current.capacitor": "A capacitor lets high frequencies through",
  "ac.graph.current.all": "One peak, where the coil and the capacitor cancel",
  "ac.graph.impedance": "Impedance",
  "ac.graph.impedance.title": "Impedance at each frequency",
  "ac.graph.impedance.y": "Impedance, Z (Ω)",
  "ac.graph.impedance.resistor": "Flat: only the resistance",
  "ac.graph.impedance.coil": "It climbs, as the coil holds back more",
  "ac.graph.impedance.capacitor": "It falls, as the capacitor holds back less",
  "ac.graph.impedance.all": "Lowest at the peak of the current, where only resistance is left",
  "ac.graph.lag": "Lateness",
  "ac.graph.lag.title": "How late the current is",
  "ac.graph.lag.y": "Behind the supply (°)",
  "ac.graph.lag.resistor": "Never early or late",
  "ac.graph.lag.coil": "Late, and later the higher the frequency",
  "ac.graph.lag.capacitor": "Early, and earlier the lower the frequency",
  "ac.graph.lag.all": "Early below the peak, late above it, in step at it",
  "ac.graph.label": "At {f} Hz the current is {i}, {step}.",

  "ac.track.y": "P.d. (V)",
  "ac.track.step": "Waves",
  "ac.track.step.title": "Supply and resistor",
  "ac.track.supply": "Supply",
  "ac.track.resistor": "Resistor (goes with the current)",
  "ac.track.step.label": "Two waves, the supply's and the resistor's. The current is {step}.",
  "ac.track.pair": "Coil and capacitor",
  "ac.track.pair.title": "Coil and capacitor",
  "ac.track.coil": "Coil",
  "ac.track.capacitor": "Capacitor",
  "ac.track.pair.label":
    "Two waves, the coil's and the capacitor's. While one is up the other is down.",

  "ac.walk.lead":
    "At resonance the coil and the capacitor cancel, so the current should be I = V ÷ R. That would make it as large as you like with a small enough resistor. But the coil is made of wire, and wire has resistance.",
  "ac.walk.label": "Resistor in a tuned circuit",
  "ac.walk.formula": "Current at the peak by I = V ÷ R",
  "ac.walk.full": "Current at the peak with a real coil",
  "ac.walk.step": "the smallest step of the ammeter, 1 mA",
  "ac.walk.steps": "steps of the ammeter",
  "ac.walk.own": "The coil's own wire has resistance",
  "ac.walk.own.words": "Its {r} Ω is {p}% of all the resistance in the circuit.",
  "ac.walk.try": "Make the resistor smaller until I = V ÷ R gives too much current.",
  "ac.walk.try.why":
    "Below {edge} the ammeter can tell. However small the resistor, the coil's own wire sets a limit to the peak. It is why a good tuning coil is wound with thick wire.",

  "ac.try.tune": "Turn the frequency up from 100 Hz until the current is as large as it goes.",
  "ac.try.tune.why":
    "At {f} Hz it is {i}. The coil and the capacitor cancel here, and only {r} Ω of resistance is left. A radio is tuned like this: one frequency gets through, and the others hardly do.",
  "ac.try.five":
    "Can one part have more volts than the supply? Get the capacitor above five times as much.",
  "ac.try.five.why":
    "It has {v} from a supply of {s} V. The coil has nearly as much the other way at the same moment, so together they come to almost nothing. Each cycle adds a little more, like pushing a swing in time.",
  "ac.try.late":
    "Take the capacitor out. Does the current now come before the supply, or after it?",
  "ac.try.late.why":
    "After it, by {d}°. A coil acts against every change in its current, so the current is always catching up.",
  "ac.try.early":
    "Now leave the capacitor in and take the coil out. Then raise the frequency. What happens to the current?",
  "ac.try.early.why":
    "It went up, from {from} to {to}. No charge ever crosses a capacitor. It fills and empties, and the oftener it does, the more current there is.",

  "ac.puzzle.higher": "A coil and a higher note",
  "ac.puzzle.higher.ask":
    "There is a resistor and a coil in the circuit, at 100 Hz. The frequency is about to go up to 300 Hz. What will the current do?",
  "ac.puzzle.higher.more": "Get larger",
  "ac.puzzle.higher.same": "Stay the same",
  "ac.puzzle.higher.less": "Get smaller",
  "ac.puzzle.higher.why":
    "The coil's reactance is 2πfL, so three times the frequency is three times the reactance. It is how a coil keeps high notes out of a bass speaker.",
  "ac.puzzle.sharper": "Less resistance",
  "ac.puzzle.sharper.ask":
    "The circuit is tuned, at the top of its peak. The resistor is about to be changed from 20 Ω to 5 Ω. What will the peak do?",
  "ac.puzzle.sharper.stays": "Grow, at the same frequency",
  "ac.puzzle.sharper.moves": "Grow, and move to another frequency",
  "ac.puzzle.sharper.lower": "Shrink, at the same frequency",
  "ac.puzzle.sharper.why":
    "Where the peak is depends only on the coil and the capacitor. Resistance sets how high and how sharp it is, and a sharp peak is what tells two radio stations apart.",
  "ac.puzzle.unmarked": "Find an unmarked capacitor",
  "ac.puzzle.unmarked.ask":
    "The mark has rubbed off this capacitor. The coil is 50 mH. Tune the circuit and work out the capacitor.",
  "ac.puzzle.unmarked.label": "Its capacitance, C",
  "ac.puzzle.unmarked.hint.peak":
    "Change the frequency until the ammeter shows the most it will. Go in steps of 1 Hz at the end.",
  "ac.puzzle.unmarked.hint.formula": "At the peak f = 1 ÷ (2π√(LC)), so C = 1 ÷ (4π²f²L).",
  "ac.puzzle.unmarked.hint.all":
    "With L = 0.050 H, C in µF is 1 000 000 ÷ (4 × 9.87 × f × f × 0.050).",
  "ac.puzzle.unmarked.why":
    "It is {c} µF. The peak is where the coil and the capacitor cancel, so if you know one of them you can find the other.",

  "ac.why":
    "An alternating supply turns round f times a second. A resistor takes no notice. A coil has an e.m.f. of its own against every change, so it holds back more at a high frequency: its reactance is 2πfL. A capacitor fills and pushes back, and holds back more at a low one: 1 ÷ (2πfC). The coil's p.d. and the capacitor's are always opposite, so they take away from each other, while the resistor's is a quarter of a cycle from both. That is why the three add like the sides of a right-angled triangle: Z = √(R² + (2πfL − 1 ÷ 2πfC)²). At f = 1 ÷ (2π√(LC)) the two cancel and the current is at its largest. Energy goes to and fro between the coil's field and the capacitor's, and the supply only makes up what the resistance takes.",
} as const;

addMessages(words);
