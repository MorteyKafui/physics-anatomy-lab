/**
 * English (en-GB) messages for Ohm's law and the potentiometer, kept apart from the shared file
 * so the other labs and the app shell do not download them. The Ohm's law lab registers them by
 * importing "@pa/i18n/ohms-law". Copy follows AGENTS.md rule 6.
 */
export const enGBOhmsLaw = {
  "findings.ohmsLaw.ammeterReversed.title": "The ammeter is the wrong way round",
  "findings.ohmsLaw.ammeterReversed.detail":
    "Current must go into the ammeter at its + terminal. Connected backwards, its needle kicks against the stop below zero and reads nothing.",
  "findings.ohmsLaw.ammeterReversed.demonstrate":
    "Follow the current from the cell's + terminal: through R, then into the ammeter's red (+) terminal and out of its black (−).",
  "findings.ohmsLaw.voltmeterReversed.title": "The voltmeter is the wrong way round",
  "findings.ohmsLaw.voltmeterReversed.detail":
    "The voltmeter's + terminal goes to the cell's + side. Backwards, its needle pins at zero.",
  "findings.ohmsLaw.voltmeterReversed.demonstrate":
    "Join red to red: the voltmeter's + to the cell's +, and its − to the cell's −.",
  "findings.ohmsLaw.metersSwapped.title": "The ammeter and voltmeter are in each other's places",
  "findings.ohmsLaw.metersSwapped.detail":
    "An ammeter goes in series, in the loop the current flows round. A voltmeter goes across what it measures, here the cell. The other way round, the voltmeter stops the current and the ammeter shorts the cell.",
  "findings.ohmsLaw.metersSwapped.demonstrate":
    "The ammeter is one link in the chain from the cell through R to the wire. The voltmeter sits beside the cell, one lead on each terminal.",
  "findings.ohmsLaw.voltmeterAcrossResistor.title": "The voltmeter is across R, not the cell",
  "findings.ohmsLaw.voltmeterAcrossResistor.detail":
    "Across R it reads I R, which rises with the current, so your graph would slope upwards and say nothing about the cell. Move its leads to the cell's terminals to read the terminal p.d.",
  "findings.ohmsLaw.voltmeterAcrossResistor.demonstrate":
    "Look at the circuit diagram: the voltmeter's two leads go either side of the cell, not either side of R.",
  "findings.ohmsLaw.jockeyToQ.title": "The jockey's lead goes to Q",
  "findings.ohmsLaw.jockeyToQ.detail":
    "From Q, the jockey cuts out the length JQ, so the current falls as you move it further from P, and the lengths in your table no longer mean what the question says. Take the lead to P.",
  "findings.ohmsLaw.jockeyToQ.demonstrate":
    "P is the end of the wire joined to the key. The jockey's lead starts there, so PJ is the length it cuts out.",
  "findings.ohmsLaw.lead.shortCircuit.title": "That lead joins the cell's + straight to its −",
  "findings.ohmsLaw.lead.shortCircuit.detail":
    "Current would run round that lead and nothing else: a short circuit, which flattens the cells and heats the leads. The lab will not let you close the key like this. Take the lead off.",
  "findings.ohmsLaw.lead.shortCircuit.demonstrate":
    "Every path from the cell's + back to its − must pass through R, the ammeter and the wire, or through the voltmeter.",
  "findings.ohmsLaw.lead.ammeterAcrossCell.title":
    "The ammeter goes between R and Q, not to the cell",
  "findings.ohmsLaw.lead.ammeterAcrossCell.detail":
    "An ammeter goes in series, one link in the chain the current flows round: from R into its + terminal, and from its − terminal to Q. Its resistance is tiny, so joined to the cell it would carry far too much current.",
  "findings.ohmsLaw.lead.ammeterAcrossCell.demonstrate":
    "Look at the diagram: A sits on the top line, between R and the end Q of the wire.",
  "findings.ohmsLaw.lead.voltmeterInSeries.title": "The voltmeter goes across the cell",
  "findings.ohmsLaw.lead.voltmeterInSeries.detail":
    "A voltmeter measures the p.d. between two points, so its two leads go either side of what it measures: here the cell, + to + and − to −. In the loop, its high resistance would stop the current.",
  "findings.ohmsLaw.lead.voltmeterInSeries.demonstrate":
    "In the diagram V hangs beside the cell: one lead to each of the cell's terminals.",
  "findings.ohmsLaw.lead.notInDiagram.title": "That lead is not in the diagram",
  "findings.ohmsLaw.lead.notInDiagram.detail":
    "Those two terminals are not joined in the circuit diagram. Take the lead off, then follow the diagram from the cell's + terminal round to its −.",
  "findings.ohmsLaw.lead.notInDiagram.demonstrate": "The lit terminals show the next lead to join.",
  "findings.ohmsLaw.wiringWrong.title": "The circuit does not match the diagram",
  "findings.ohmsLaw.wiringWrong.detail":
    "{terminals} terminals are joined to the wrong places. The lit terminals are the ones to check against the circuit diagram.",
  "findings.ohmsLaw.keyLeftClosed.title": "The key was closed for {seconds} s",
  "findings.ohmsLaw.keyLeftClosed.detail":
    "While current flows, the cell runs down: in that time its emf fell by about {millivolts} mV, so later readings sit below the line. Open the key as soon as each reading is taken.",
  "findings.ohmsLaw.keyLeftClosed.demonstrate":
    "Close the key, read both meters, then open it again before you move the jockey.",
  "findings.ohmsLaw.jockeySlid.title": "The jockey was slid along the wire",
  "findings.ohmsLaw.jockeySlid.detail":
    "Sliding it scraped {centimetres} cm of the wire thinner, so that stretch now has about {percent}% more resistance per centimetre and the wire is no longer uniform. Lift the jockey, move it, then press it down.",
  "findings.ohmsLaw.jockeySlid.demonstrate":
    "Lift the jockey clear of the wire, set it over the next mark, and tap it straight down.",
  // Meet the apparatus: the part cards.
  "experiments.ohms-law.meet.fig": "Fig. 1  Meet the apparatus",
  "experiments.ohms-law.meet.title": "The apparatus, part by part",
  "experiments.ohms-law.meet.benchAlt": "The Ohm's law bench with the {part} lit",
  "experiments.ohms-law.meet.diagram": "In the circuit diagram",
  "experiments.ohms-law.meet.both": "Tap a part on the bench or in the diagram: both light it.",
  "experiments.ohms-law.meet.real": "Real look",
  "experiments.ohms-law.meet.apart": "Taken apart",
  "experiments.ohms-law.meet.for": "What it is for",
  "experiments.ohms-law.meet.handle": "How to handle it",
  "experiments.ohms-law.meet.least": "Least count",
  "experiments.ohms-law.meet.symbol": "In a diagram",
  "experiments.ohms-law.meet.next": "Next part",
  "experiments.ohms-law.meet.done": "Got it: on to Predict",
  "experiments.ohms-law.parts.leastCountNone": "None: it is not read",
  "experiments.ohms-law.parts.cells.name": "Dry cells",
  "experiments.ohms-law.parts.cells.what":
    "Two dry cells in series, in a holder. Together they are the source whose emf E (about {emf} V) and internal resistance r you will find.",
  "experiments.ohms-law.parts.cells.handle":
    "Never join the two terminals with a bare lead. A cell giving current runs down, so keep the key open between readings.",
  "experiments.ohms-law.parts.cells.symbol":
    "A long line and a short line for each cell; the long line is +.",
  "experiments.ohms-law.parts.key.name": "Plug key",
  "experiments.ohms-law.parts.key.what":
    "Two brass blocks with a gap between them. Pushing the brass plug into the gap closes the circuit; pulling it out opens it.",
  "experiments.ohms-law.parts.key.handle":
    "Push the plug in only while you read the meters, and pull it out as soon as you have.",
  "experiments.ohms-law.parts.key.symbol": "Two small circles with a gap, marked K.",
  "experiments.ohms-law.parts.resistor.name": "Resistor R",
  "experiments.ohms-law.parts.resistor.what":
    "Resistance wire wound on a ceramic former, about {ohms} Ω. It keeps the current inside the ammeter's range.",
  "experiments.ohms-law.parts.resistor.handle":
    "Clamp each lead's bare end under a terminal screw, tight, so the contact adds no resistance.",
  "experiments.ohms-law.parts.resistor.symbol": "A small rectangle, marked R.",
  "experiments.ohms-law.parts.ammeter.name": "Ammeter",
  "experiments.ohms-law.parts.ammeter.what":
    "Measures the current I round the circuit. It goes in series, so all the current flows through it.",
  "experiments.ohms-law.parts.ammeter.handle":
    "Red (+) towards the cells' +. Read with your eye straight over the needle, so the needle hides its reflection in the mirror strip.",
  "experiments.ohms-law.parts.ammeter.leastCount": "{least} A, on a 0 to {max} A scale",
  "experiments.ohms-law.parts.ammeter.symbol": "A circle with A in it.",
  "experiments.ohms-law.parts.voltmeter.name": "Voltmeter",
  "experiments.ohms-law.parts.voltmeter.what":
    "Measures the potential difference V across the cells. It goes across them, one lead to each terminal.",
  "experiments.ohms-law.parts.voltmeter.handle":
    "Red (+) to the cells' +, black (−) to their −. Read it the moment you close the key.",
  "experiments.ohms-law.parts.voltmeter.leastCount": "{least} V, on a 0 to {max} V scale",
  "experiments.ohms-law.parts.voltmeter.symbol": "A circle with V in it.",
  "experiments.ohms-law.parts.wire.name": "Potentiometer wire",
  "experiments.ohms-law.parts.wire.what":
    "{wireLength} m of uniform constantan wire stretched between the brass blocks P and Q, over a metre rule. The jockey's lead runs from P, so pressing it at J cuts the length PJ out of the circuit.",
  "experiments.ohms-law.parts.wire.handle":
    "Read PJ from the rule straight under the jockey's edge. Do not bend or scratch the wire.",
  "experiments.ohms-law.parts.wire.leastCount": "{least} cm, on the metre rule",
  "experiments.ohms-law.parts.wire.symbol": "A straight line PQ.",
  "experiments.ohms-law.parts.jockey.name": "Jockey",
  "experiments.ohms-law.parts.jockey.what":
    "A knife edge on an insulated handle. It touches the wire at one point, J, and carries the current there.",
  "experiments.ohms-law.parts.jockey.handle":
    "Press it straight down and lift it straight up. Never slide it along the wire: that scrapes it thinner.",
  "experiments.ohms-law.parts.jockey.symbol": "An arrow head touching the wire, marked J.",
  "experiments.ohms-law.parts.leads.name": "Connecting leads",
  "experiments.ohms-law.parts.leads.what":
    "Insulated copper wires with bare ends. Red is used on the + side, black on the rest, so the circuit is easy to check.",
  "experiments.ohms-law.parts.leads.handle":
    "Join one lead per line of the diagram. Clamp the bare end under the terminal, not the insulation.",
  "experiments.ohms-law.parts.leads.symbol": "The straight lines joining the symbols.",
  // The apparatus shelf.
  "experiments.ohms-law.shelf.fig": "Fig. 1  The apparatus shelf",
  "experiments.ohms-law.shelf.title": "Take what the circuit needs",
  "experiments.ohms-law.shelf.text":
    "Everything in the diagram is here, with a few things it does not need. Tap each part you will use.",
  "experiments.ohms-law.shelf.bench": "On your bench",
  "experiments.ohms-law.shelf.count": "{n} of {total} parts",
  "experiments.ohms-law.shelf.start": "Start wiring",
  "experiments.ohms-law.shelf.rheostat.name": "Slide rheostat",
  "experiments.ohms-law.shelf.rheostat.why":
    "A rheostat varies the current too, but in this practical the jockey on the wire does that. It is not in the diagram.",
  "experiments.ohms-law.shelf.galvanometer.name": "Galvanometer",
  "experiments.ohms-law.shelf.galvanometer.why":
    "A galvanometer finds where no current flows. Here you need the current and the p.d. themselves, from the ammeter and voltmeter.",
  "experiments.ohms-law.shelf.bulb.name": "Torch bulb in a holder",
  "experiments.ohms-law.shelf.bulb.why":
    "A bulb's resistance changes as its filament heats up. The diagram uses the fixed resistor R.",
  // The coach on the bench.
  "experiments.ohms-law.coach.takeOff": "Take the lead off",
  "experiments.ohms-law.coach.next": "Next lead: {from} to {to}.",
  "experiments.ohms-law.coach.fixedLead":
    "The coach took the wrong lead off and joined {from} to {to}.",
  "experiments.ohms-law.coach.fixedMeter":
    "The coach swapped the leads on the {instrument}'s terminals.",
  "experiments.ohms-law.coach.swapLeads": "Swap its two leads",
  "experiments.ohms-law.coach.meterBackwards.ammeter": "ammeter",
  "experiments.ohms-law.coach.meterBackwards.voltmeter": "voltmeter",
  // Guided measuring.
  "experiments.ohms-law.measure.next.none":
    "Next reading: with the jockey off the wire, close the key and read both meters.",
  "experiments.ohms-law.measure.next.at":
    "Next reading: lift the jockey, set it over {pj} cm, press it down, close the key and read both meters.",
  "experiments.ohms-law.measure.next.again":
    "Second set, PJ decreasing: lift the jockey, set it over {pj} cm, press it down, close the key and read both meters.",
  "experiments.ohms-law.measure.next.againNone":
    "Last reading of the second set: with the jockey off the wire, close the key and read both meters.",
  "experiments.ohms-law.measure.next.done":
    "Every reading the question asks for is in. Finish measuring, or repeat any you doubt.",
  "experiments.ohms-law.measure.goTo": "Set the jockey at {pj} cm",
  "experiments.ohms-law.measure.offWire": "Lift the jockey off the wire",
  "experiments.ohms-law.measure.table.pj": "PJ / cm",
  "experiments.ohms-law.measure.table.i": "I / A",
  "experiments.ohms-law.measure.table.v": "V / V",
  "experiments.ohms-law.measure.table.caption":
    "Your readings, one row each, as the table will have them",
  "experiments.ohms-law.labels.key": "Key to the parts",
  "experiments.ohms-law.workspace.slide": "Slide along the bench",
  "experiments.ohms-law.workspace.label": "The bench: slide along it with the arrow keys",
  "experiments.ohms-law.drill.text":
    "Read the ammeter and the voltmeter as you will in the practical: the needles are set where this bench's readings will put them. It is not marked, and you can skip it.",
  "experiments.ohms-law.drill.ammeter.tab": "Read the ammeter",
  "experiments.ohms-law.drill.voltmeter.tab": "Read the voltmeter",
  "experiments.ohms-law.drill.ammeter.name": "ammeter",
  "experiments.ohms-law.drill.voltmeter.name": "voltmeter",
  "experiments.ohms-law.drill.ammeter.ask": "What does the ammeter read?",
  "experiments.ohms-law.drill.voltmeter.ask": "What does the voltmeter read?",
  "experiments.ohms-law.drill.dialAlt":
    "The {instrument}'s dial, close up, its needle set to a reading",
  "experiments.ohms-law.drill.step1":
    "Find the numbered marks either side of the needle, then count the small divisions from the lower one: each is {least} {unit}.",
  "experiments.ohms-law.drill.step2":
    "Look straight down on the needle, so it hides its own reflection in the mirror strip. From the side, it seems to point at the wrong mark.",
  "experiments.ohms-law.drill.step3":
    "Write the reading to {places} decimal places: the least count's place.",
  "experiments.ohms-law.drill.result.right.title": "Right",
  "experiments.ohms-law.drill.result.right.text": "The needle is at {value} {unit}.",
  "experiments.ohms-law.drill.result.short.title": "Nearly: one more place",
  "experiments.ohms-law.drill.result.short.text":
    "The needle is at {value} {unit}. Write the last place too: the scale reads to {least} {unit}, so leaving it off says less than you saw.",
  "experiments.ohms-law.drill.result.wrong.title": "Not quite",
  "experiments.ohms-law.drill.result.wrong.text":
    "The needle is at {value} {unit}. Start from the numbered mark below it and count the divisions, {least} {unit} each.",
  "experiments.ohms-law.measure.dialAmmeter": "The ammeter's dial, close up: read I to {least} A",
  "experiments.ohms-law.measure.dialVoltmeter":
    "The voltmeter's dial, close up: read V to {least} V",
  "experiments.ohms-law.title": "Ohm's law and the potentiometer",
  "experiments.ohms-law.figure": "Fig. 1",
  "experiments.ohms-law.build.removeShort": "Remove",
  "experiments.ohms-law.question.title": "The terminal p.d. of a cell",
  "experiments.ohms-law.question.text":
    "Connect the circuit in the diagram. Close the key and record the ammeter reading I and the voltmeter reading V with the jockey not touching the wire. Then press the jockey on the wire at J, with PJ = 40 cm, and record I and V. Repeat with PJ = 50, 60, 70 and 80 cm. Plot I against V, and find the slope of the graph and the value of V when I = 0.",
  "experiments.ohms-law.predict.title": "What will the voltmeter do?",
  "experiments.ohms-law.predict.text":
    "Pressing the jockey further from P cuts more of the wire out of the circuit, so more current flows. As the current rises, what happens to the voltmeter reading across the cell?",
  "experiments.ohms-law.predict.rise": "It rises",
  "experiments.ohms-law.predict.fall": "It falls",
  "experiments.ohms-law.predict.same": "It stays the same",
  "experiments.ohms-law.predict.saved": "You said: {choice}. Measure and see.",
  "experiments.ohms-law.build.title": "Wire the circuit",
  "experiments.ohms-law.build.why":
    "Join two terminals with a lead: drag from one to the other, or choose one and then the other. Follow the diagram; the order you join them in does not matter.",
  "experiments.ohms-law.build.diagram":
    "Circuit diagram: the cells E, the key K, the resistor R and the ammeter A in series with the potentiometer wire PQ; the jockey J on the wire is joined to P; the voltmeter V is across the cells.",
  "experiments.ohms-law.build.joined": "{count} of {total} leads joined",
  "experiments.ohms-law.build.remove": "Remove the lead from {from} to {to}",
  "experiments.ohms-law.build.from": "Lead from {terminal}: choose where it goes",
  "experiments.ohms-law.build.connected": "Lead joined: {from} to {to}",
  "experiments.ohms-law.build.cancel": "Cancel this lead",
  "experiments.ohms-law.leads.cell+~R.1": "The cells' + to R",
  "experiments.ohms-law.leads.R.2~A+": "R to the ammeter's +",
  "experiments.ohms-law.leads.A-~wire.Q": "The ammeter's − to Q",
  "experiments.ohms-law.leads.jockey~wire.P": "The jockey's lead to P",
  "experiments.ohms-law.leads.wire.P~key.1": "P to the key",
  "experiments.ohms-law.leads.key.2~cell-": "The key to the cells' −",
  "experiments.ohms-law.leads.V+~cell+": "The voltmeter's + to the cells' +",
  "experiments.ohms-law.leads.V-~cell-": "The voltmeter's − to the cells' −",
  "experiments.ohms-law.terminals.cell+": "the cells' + terminal",
  "experiments.ohms-law.terminals.cell-": "the cells' − terminal",
  "experiments.ohms-law.terminals.key.1": "the key's left terminal",
  "experiments.ohms-law.terminals.key.2": "the key's right terminal",
  "experiments.ohms-law.terminals.R.1": "R's left terminal",
  "experiments.ohms-law.terminals.R.2": "R's right terminal",
  "experiments.ohms-law.terminals.A+": "the ammeter's + terminal",
  "experiments.ohms-law.terminals.A-": "the ammeter's − terminal",
  "experiments.ohms-law.terminals.V+": "the voltmeter's + terminal",
  "experiments.ohms-law.terminals.V-": "the voltmeter's − terminal",
  "experiments.ohms-law.terminals.wire.P": "the end P of the wire",
  "experiments.ohms-law.terminals.wire.Q": "the end Q of the wire",
  "experiments.ohms-law.terminals.jockey": "the jockey",
  "experiments.ohms-law.check.title": "Check the circuit",
  "experiments.ohms-law.check.right": "The circuit matches the diagram. Next, take the readings.",
  "experiments.ohms-law.check.fix": "Back to wiring",
  "experiments.ohms-law.measure.title": "Read I and V",
  "experiments.ohms-law.measure.why":
    "Close the key, press the jockey at the length, and read both meters with your eye square-on. Then open the key straight away, so the cell does not run down. Take a reading with the jockey lifted, then at PJ = 40, 50, 60, 70 and 80 cm; then take them all again with PJ decreasing, for the second set.",
  "experiments.ohms-law.measure.closeKey": "Close the key",
  "experiments.ohms-law.measure.openKey": "Open the key",
  "experiments.ohms-law.measure.position": "Jockey position, PJ",
  "experiments.ohms-law.measure.press": "Press the jockey",
  "experiments.ohms-law.measure.lift": "Lift the jockey",
  "experiments.ohms-law.measure.ammeter": "Ammeter, reads to {least} A",
  "experiments.ohms-law.measure.voltmeter": "Voltmeter, reads to {least} V",
  "experiments.ohms-law.measure.keyClosedFor": "Key closed for",
  "experiments.ohms-law.measure.pinnedLow": "The needle is hard against the stop below zero",
  "experiments.ohms-law.measure.pinnedHigh": "The needle is hard against full scale",
  "experiments.ohms-law.measure.take": "Take this reading",
  "experiments.ohms-law.measure.readings": "Readings so far",
  "experiments.ohms-law.measure.none":
    "None yet. Close the key and take the first with the jockey lifted.",
  "experiments.ohms-law.measure.reading": "{position}: {current} A, {voltage} V",
  "experiments.ohms-law.measure.noContact": "No contact",
  "experiments.ohms-law.tabulate.title": "Tabulate your readings",
  "experiments.ohms-law.tabulate.why":
    "Record PJ, I and V for each position, with the units in the headings and each reading to the ammeter's or voltmeter's least count.",
  "experiments.ohms-law.plot.title": "Plot I against V",
  "experiments.ohms-law.plot.why":
    "Put I on the vertical axis and V on the horizontal, both starting from zero, so the line can be carried on to meet the V axis. Then draw the best straight line and a large slope triangle.",
  "experiments.ohms-law.analyse.title": "Find E and r",
  "experiments.ohms-law.analyse.why":
    "The slope of your line is −1 ⁄ r, and the line meets the V axis at E, where no current flows.",
  "experiments.ohms-law.analyse.slopeLead": "slope = CB ⁄ AC = {rise} {yu} ⁄ {run} {xu} =",
  "experiments.ohms-law.analyse.eLead": "E = V where I = 0, read from your line =",
  "experiments.ohms-law.analyse.rLead": "r = −1 ⁄ slope = −1 ⁄ ({slope}) =",
  "experiments.ohms-law.analyse.otherGraph":
    "Your graph is {y} against {x}. E and r come from a graph of I against V.",
  "experiments.ohms-law.conclude.text":
    "From your graph, the cell's emf E is {E} and its internal resistance r is {r}. The voltmeter reads less than E whenever current flows, because part of E drives the current through the cell itself.",
  "experiments.ohms-law.bench":
    "{state}. The key is {key}. {jockey}. The ammeter reads {current} A and the voltmeter {voltage} V.",
  "experiments.ohms-law.benchWired": "The circuit has {count} leads",
  "experiments.ohms-law.keyOpen": "open",
  "experiments.ohms-law.keyClosed": "closed",
  "experiments.ohms-law.jockeyLifted": "The jockey is lifted",
  "experiments.ohms-law.jockeyPressed": "The jockey is pressed at PJ = {pj} cm",
  "experiments.ohms-law.explain.title": "Why the voltmeter reading falls",
  "experiments.ohms-law.explain.text":
    "The cell's emf E drives the current round the circuit and through the cell itself. The cell has its own resistance r, which uses up part of E as the current passes, so the p.d. across its terminals is less.",
  "experiments.ohms-law.explain.graph":
    "Rearranged, I = (E − V) ⁄ r. A graph of I against V is a straight line with slope −1 ⁄ r, and it meets the V axis at E, where no current flows.",
  "experiments.ohms-law.explain.V": "terminal p.d., across the cell · V · the voltmeter",
  "experiments.ohms-law.explain.E": "emf of the cell · V · where the line meets the V axis",
  "experiments.ohms-law.explain.I": "current in the circuit · A · the ammeter",
  "experiments.ohms-law.explain.r": "internal resistance of the cell · Ω · from the slope",
  "experiments.ohms-law.tips.title": "Precautions examiners look for",
  "experiments.ohms-law.tips.1":
    "I opened the key as soon as each reading was taken, so the cell did not run down.",
  "experiments.ohms-law.tips.2": "I avoided short circuits.",
  "experiments.ohms-law.tips.3": "I made sure all connections were tight.",
  "experiments.ohms-law.tips.4": "I did not slide the jockey along the wire.",
  "experiments.ohms-law.tips.5": "I read the meters with my eye directly in front of the needle.",
  "lab.ohmsLaw.refused.same-terminal": "A lead needs two different terminals.",
  "lab.ohmsLaw.refused.lead-exists": "Those two terminals are already joined.",
  "lab.ohmsLaw.refused.no-such-lead": "There is no lead there to remove.",
  "lab.ohmsLaw.refused.key-already-closed": "The key is already closed.",
  "lab.ohmsLaw.refused.key-already-open": "The key is already open.",
  "lab.ohmsLaw.refused.off-the-wire": "The jockey must touch the wire, between P and Q.",
  "lab.ohmsLaw.refused.jockey-not-pressed": "The jockey is not on the wire.",
  "lab.ohmsLaw.refused.jockey-already-pressed":
    "Lift the jockey before you press it somewhere else.",
  "lab.ohmsLaw.unsafe.short-circuit":
    "The key will not close: a lead joins the cell's terminals directly, which would short-circuit it.",
  "lab.ohmsLaw.unsafe.ammeter-over-range":
    "The key will not close: the current would push the ammeter past its 1 A full scale.",
  "lab.ohmsLaw.unsafe.voltmeter-over-range":
    "The key will not close: the voltage would push the voltmeter past its 3 V full scale.",
} as const;
