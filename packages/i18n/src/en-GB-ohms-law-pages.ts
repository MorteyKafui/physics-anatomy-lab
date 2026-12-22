/**
 * English (en-GB) messages for the Ohm's law pages around the lab: the report, the print sheets,
 * the exam and the model check. Kept apart from the lab's own messages so the lab does not
 * download them (the lab's JavaScript budget); those pages register them by importing
 * "@pa/i18n/ohms-law-pages".
 */
export const enGBOhmsLawPages = {
  "experiments.ohms-law.report.title": "{experiment}: the emf and internal resistance of a cell",
  "experiments.ohms-law.report.aim":
    "To determine the emf E and the internal resistance r of a cell, using a potentiometer wire, an ammeter and a voltmeter.",
  "experiments.ohms-law.report.apparatus.cells": "Two {emf} V dry cells in series, in a holder (E)",
  "experiments.ohms-law.report.apparatus.resistor": "A {r} Ω resistor (R)",
  "experiments.ohms-law.report.apparatus.ammeter": "An ammeter reading 0 to {max} A (A)",
  "experiments.ohms-law.report.apparatus.voltmeter": "A voltmeter reading 0 to {max} V (V)",
  "experiments.ohms-law.report.apparatus.wire":
    "A potentiometer wire {length} m long, on a metre rule (PQ)",
  "experiments.ohms-law.report.apparatus.jockey": "A jockey (J)",
  "experiments.ohms-law.report.apparatus.key": "A plug key (K)",
  "experiments.ohms-law.report.apparatus.leads": "Connecting leads",
  "experiments.ohms-law.report.benchCaption":
    "The circuit. The cells E, the key K, the resistor R, the ammeter A and the wire PQ in series, the voltmeter V across the cells, and the jockey J on a lead from P.",
  "experiments.ohms-law.report.benchCaptionAsWired": "The circuit as it was wired.",
  "experiments.ohms-law.report.benchAlt": "{caption}: the circuit on the bench",
  "experiments.ohms-law.report.legend.E": "two dry cells",
  "experiments.ohms-law.report.legend.K": "plug key",
  "experiments.ohms-law.report.legend.R": "resistor",
  "experiments.ohms-law.report.legend.A": "ammeter",
  "experiments.ohms-law.report.legend.V": "voltmeter",
  "experiments.ohms-law.report.legend.PQ": "potentiometer wire",
  "experiments.ohms-law.report.legend.J": "jockey",
  "experiments.ohms-law.report.values.leads": "{count} leads",
  "experiments.ohms-law.report.theory":
    "A cell of emf E and internal resistance r that drives a current I has a terminal potential difference V = E − Ir. So I = (E − V) ⁄ r: a graph of I against V is a straight line of slope −1 ⁄ r, which meets the V axis, where I = 0, at V = E. Pressing the jockey on the wire at J cuts the length PJ out of the circuit, so the current rises and V falls.",
  "experiments.ohms-law.report.method.wire":
    "I connected the circuit as in Fig. 1, with the voltmeter across the cells.",
  "experiments.ohms-law.report.method.wireAsIs": "I connected the circuit as in Fig. 1.",
  "experiments.ohms-law.report.method.readings":
    "With the key closed, I read I and V with the jockey off the wire, then with it pressed on the wire at each position from PJ = {min} cm to {max} cm. I opened the key after each reading.",
  "experiments.ohms-law.report.method.repeat":
    "I took a second set of readings with PJ decreasing.",
  "experiments.ohms-law.report.method.analyse":
    "I plotted I against V, drew the best straight line, and found its slope and where it meets the V axis.",
  "experiments.ohms-law.report.method.analyseOther":
    "I plotted {y} against {x} and drew the best straight line.",
  "experiments.ohms-law.report.observations.meters":
    "The ammeter read to {amps} A and the voltmeter to {volts} V. I took {n} readings.",
  "experiments.ohms-law.report.observations.positions":
    "The jockey was pressed at {positions} positions, from PJ = {min} cm to {max} cm.",
  "experiments.ohms-law.report.observations.one":
    "The jockey was pressed at one position, PJ = {min} cm.",
  "experiments.ohms-law.report.observations.noContact":
    "One set was taken with the jockey off the wire.",
  "experiments.ohms-law.report.table":
    "Table 1 The ammeter and voltmeter readings at each position of the jockey.",
  "experiments.ohms-law.report.graph":
    "Fig. 2 {caption} The slope is found from triangle ABC, and E where the line meets the V axis.",
  "experiments.ohms-law.report.calcE": "E = V where I = 0, read from the line: {E}",
  "experiments.ohms-law.report.calcR": "r = −1 ⁄ slope = −1 ⁄ ({slope}) = {r}",
  "experiments.ohms-law.report.precaution.key":
    "I opened the key as soon as each reading was taken, so the cells did not run down.",
  "experiments.ohms-law.report.precaution.jockey":
    "I pressed the jockey on the wire and lifted it off, and did not slide it along the wire.",
  "experiments.ohms-law.report.precaution.parallax":
    "I read each scale with my eye directly above the pointer, to avoid parallax.",
  "experiments.ohms-law.report.precaution.connections":
    "I made sure every connection was clean and tight.",
  "experiments.ohms-law.report.precaution.repeat":
    "I took a second set of readings with PJ decreasing and used the mean of each pair.",
  "experiments.ohms-law.report.source.keyLeftClosed":
    "The key was left closed between readings, so the cells ran down and some readings of V were low.",
  "experiments.ohms-law.report.source.jockeySlid":
    "The jockey was slid along the wire, which scrapes it, so its resistance is no longer the same all along.",
  "experiments.ohms-law.report.source.leastCount":
    "The meters read only to {amps} A and {volts} V.",
  "experiments.ohms-law.report.source.voltmeter":
    "The voltmeter takes a small current of its own, so the line meets the V axis a little below E.",
  "experiments.ohms-law.report.source.contact":
    "The contact between the jockey and the wire has a small resistance of its own.",
  "experiments.ohms-law.report.conclusion":
    "The emf of the cells was found to be {E}, and their internal resistance {r}. The voltmeter reads less than E whenever current flows, because part of E drives the current through the cells themselves.",
  "experiments.ohms-law.sheet.drawingTitle":
    "Ohm's law and the potentiometer: how the line gives E and r",
  "experiments.ohms-law.sheet.style": "Find E and r from one graph",
  "experiments.ohms-law.sheet.question": "Why does a cell's voltage drop when it drives a current?",
  "experiments.ohms-law.sheet.lead":
    "Part of a cell's emf is spent driving the current through the cell itself. Plot I against V, and one straight line gives both the emf and the internal resistance.",
  "experiments.ohms-law.sheet.n.E": "emf, where the line meets the V axis",
  "experiments.ohms-law.sheet.n.r": "internal resistance, −1 ⁄ slope",
  "experiments.ohms-law.sheet.n.slope": "slope of I against V",
  "experiments.ohms-law.sheet.n.positions": "positions of the jockey",
  "experiments.ohms-law.sheet.n.lost": "lost inside the cells at PJ = {last} cm",
  "experiments.ohms-law.sheet.part.E":
    "Two {cellEmf} V cells in series. Part of their emf drives the current through the cells themselves.",
  "experiments.ohms-law.sheet.part.K":
    "Open it as soon as each reading is taken, or the cells run down.",
  "experiments.ohms-law.sheet.part.R": "{R} Ω. It keeps the current within the ammeter's range.",
  "experiments.ohms-law.sheet.part.A":
    "In series with the cells. Reads 0 to {ampsMax} A, to {amps} A.",
  "experiments.ohms-law.sheet.part.V":
    "Across the cells, so it reads their terminal p.d. Reads 0 to {voltsMax} V, to {volts} V.",
  "experiments.ohms-law.sheet.part.PQ":
    "{length} m of constantan, {wireOhms} Ω. Pressing the jockey at J cuts the length PJ out of the circuit.",
  "experiments.ohms-law.sheet.part.J":
    "Press it on the wire and lift it off. Sliding it scrapes the wire.",
  "experiments.ohms-law.sheet.spec.cells": "Cells",
  "experiments.ohms-law.sheet.spec.cellsValue":
    "Two {cellEmf} V dry cells: E = {emf} V, r = {cellR} Ω",
  "experiments.ohms-law.sheet.spec.resistor": "Resistor R",
  "experiments.ohms-law.sheet.spec.resistorValue": "{R} Ω",
  "experiments.ohms-law.sheet.spec.wire": "Wire PQ",
  "experiments.ohms-law.sheet.spec.wireValue": "{length} m of constantan, {wireOhms} Ω",
  "experiments.ohms-law.sheet.spec.ammeter": "Ammeter",
  "experiments.ohms-law.sheet.spec.ammeterValue": "0 to {ampsMax} A, reads to {amps} A",
  "experiments.ohms-law.sheet.spec.voltmeter": "Voltmeter",
  "experiments.ohms-law.sheet.spec.voltmeterValue": "0 to {voltsMax} V, reads to {volts} V",
  "experiments.ohms-law.sheet.spec.positions": "Jockey",
  "experiments.ohms-law.sheet.spec.positionsValue": "PJ = {list} cm",
  "experiments.ohms-law.sheet.spec.result": "From the line",
  "experiments.ohms-law.sheet.spec.resultValue": "E = {E} V, r = {r} Ω",
  "experiments.ohms-law.sheet.step.wire.title": "Wire the circuit",
  "experiments.ohms-law.sheet.step.wire.text":
    "Join the cells, the key K, the resistor R, the ammeter and the wire PQ in series, and the voltmeter across the cells. A lead from P ends in the jockey J.",
  "experiments.ohms-law.sheet.step.noContact.title": "Read with the jockey off the wire",
  "experiments.ohms-law.sheet.step.noContact.text":
    "Close the key and read both meters: I = {I0} A and V = {V0} V. Then open the key.",
  "experiments.ohms-law.sheet.step.jockey.title": "Press the jockey at PJ = {pj} cm",
  "experiments.ohms-law.sheet.step.jockey.text":
    "The length PJ is cut out of the circuit, so the current rises to {I} A and V falls to {V} V. Read both meters, then lift the jockey.",
  "experiments.ohms-law.sheet.step.positions.title": "Repeat at {count} positions",
  "experiments.ohms-law.sheet.step.positions.text":
    "Take I and V at PJ = {list} cm, opening the key after each reading so the cells do not run down. Then take them again with PJ decreasing.",
  "experiments.ohms-law.sheet.step.plot.title": "Plot I against V",
  "experiments.ohms-law.sheet.step.plot.text":
    "The line's slope is {slope} A V⁻¹, so r = −1 ⁄ slope = {r} Ω. Carried on to the V axis, where I = 0, it meets it at E = {E} V.",
  "experiments.ohms-law.sheet.why.title": "Why open the key after each reading?",
  "experiments.ohms-law.sheet.why.text":
    "While a dry cell drives a current, its emf sags a little as it polarises, and it recovers while the key is open. Leave the key closed and the later readings of V come out low, so those points fall below the line.",
  "experiments.ohms-law.sheet.motto": "Press, read, lift, open the key",
  "experiments.ohms-law.exam.question.meta":
    "Question 1 · Ohm's law and the potentiometer · {minutes} minutes",
  "experiments.ohms-law.exam.question.lead":
    "Find the emf and the internal resistance of the cells.",
  "experiments.ohms-law.exam.question.1":
    "Connect the circuit as shown in the diagram, with the voltmeter across the cells.",
  "experiments.ohms-law.exam.question.2":
    "Close the key K. Record the ammeter reading I and the voltmeter reading V with the jockey not touching the wire.",
  "experiments.ohms-law.exam.question.3":
    "Press the jockey on the wire at J, with PJ = {list} cm in turn, and record I and V at each. Open the key after each reading.",
  "experiments.ohms-law.exam.question.4":
    "Tabulate your readings. Plot a graph of I on the vertical axis against V on the horizontal axis.",
  "experiments.ohms-law.exam.question.5":
    "Find the slope s of the graph and the value of V where I = 0. Calculate r = −1 ⁄ s. State two precautions you took.",
  "experiments.ohms-law.exam.question.6":
    "Part (b): answer the questions that follow the experiment.",
  "experiments.ohms-law.exam.item.circuit": "Circuit connected as the diagram shows",
  "experiments.ohms-law.exam.item.voltmeterAcross": "Voltmeter across the cells",
  "experiments.ohms-law.exam.item.positions": "Readings at five positions of the jockey",
  "experiments.ohms-law.exam.item.noContact": "A reading with the jockey off the wire",
  "experiments.ohms-law.exam.item.decimals": "Readings to the meters' least counts",
  "experiments.ohms-law.exam.item.means": "Means of I and V worked out correctly",
  "experiments.ohms-law.exam.item.keyOpened": "Key opened between readings",
  "experiments.ohms-law.exam.item.axes": "I plotted against V, axes labelled",
  "experiments.ohms-law.exam.item.E": "E where the line meets the V axis, with its unit",
  "experiments.ohms-law.exam.item.r": "r from −1 ⁄ slope, with its unit",
  "experiments.ohms-law.exam.lost.circuit": "The circuit is not connected as the diagram shows.",
  "experiments.ohms-law.exam.lost.voltmeterAcross": "The voltmeter is not across the cells.",
  "experiments.ohms-law.exam.lost.positions": "Positions read: {n} of 5.",
  "experiments.ohms-law.exam.lost.noContact": "No reading with the jockey off the wire.",
  "experiments.ohms-law.exam.lost.meterDecimals": "Readings off the meters' least counts: {n}.",
  "experiments.ohms-law.exam.lost.noMeans": "No columns for the means of I and V.",
  "experiments.ohms-law.exam.lost.keyOpened":
    "The key was left closed between readings, so the cells ran down.",
  "experiments.ohms-law.exam.lost.axesIV": "The graph is not I against V.",
  "experiments.ohms-law.exam.q.lost-volts":
    "At PJ = {pj} cm the ammeter reads {I} A and the voltmeter {V} V. The emf of the cells is {E} V. Find the lost volts and the internal resistance r.",
  "experiments.ohms-law.exam.a.lost-volts":
    "Lost volts = E − V = {E} − {V} = {lost} V. r = lost volts ⁄ I = {lost} ⁄ {I} = {r} Ω.",
  "experiments.ohms-law.exam.q.no-contact":
    "With the jockey off the wire, the voltmeter still reads less than the emf. Why?",
  "experiments.ohms-law.exam.a.no-contact":
    "The key is closed, so the cells still drive a current through R, the ammeter and the whole wire: {I} A. Part of the emf drives that current through the cells themselves, so V = {V} V, {lost} V below E.",
  "experiments.ohms-law.exam.q.constantan":
    "Why is a potentiometer wire made of constantan and not copper?",
  "experiments.ohms-law.exam.a.constantan":
    "Constantan's resistance hardly changes as it warms, so the wire's resistance stays the same while current flows. Its resistivity is also high, so a metre of wire has a useful resistance.",
  // The model check (data templates brief, decision 4).
  "experiments.ohms-law.check.note":
    "Leave PJ empty for the reading with the jockey off the wire. Read the ammeter and the voltmeter twice at each position.",
  "experiments.ohms-law.check.marked": "Marked e.m.f. of the cells E",
  "experiments.ohms-law.check.agrees": "Your readings lie on one straight line",
  "experiments.ohms-law.check.template.body":
    "Fill it in during your lab. The positions are set as the book has them, with the first row for the reading with the jockey off the wire; read I and V twice at each. Add the e.m.f. marked on your cells if you know it.",
  "experiments.ohms-law.check.table.note":
    "I and V are worked out here as the means of your two readings of each.",
  "experiments.ohms-law.check.graph.title": "Fig. 1  I against V: your readings and your line",
  "experiments.ohms-law.check.graph.label":
    "{n} readings of I against V, and your best line through them, out to where it meets the V axis.",
  "experiments.ohms-law.check.shift.on":
    "Your line meets the V axis at the e.m.f. marked on the cells, within its error.",
  "experiments.ohms-law.check.shift.unmarked":
    "Add the e.m.f. marked on your cells to compare E with it.",
  "experiments.ohms-law.check.shift.found.below":
    "Your line meets the V axis below the e.m.f. marked on the cells.",
  "experiments.ohms-law.check.shift.found.above":
    "Your line meets the V axis above the e.m.f. marked on the cells.",
  "experiments.ohms-law.check.shift.figure": "E = {E} V, marked {marked} V, {errors} errors",
  "experiments.ohms-law.check.shift.figure.unmarked": "E = {E} V",
  "experiments.ohms-law.check.spread.on":
    "Your points spread as much as the meters' least counts give, no more.",
  "experiments.ohms-law.check.spread.found":
    "Your points spread {times} times more than the meters' least counts give.",
  "experiments.ohms-law.check.spread.figure": "{value} A, {ratio} ×",
  "experiments.ohms-law.check.shift.below":
    "Your line gives E = {E} V, below the {marked} V marked on the cells. Cells that have been used a lot give less than their marking, and a voltmeter that reads low from a zero error moves the whole line to the left.",
  "experiments.ohms-law.check.shift.above":
    "Your line gives E = {E} V, above the {marked} V marked on the cells. New dry cells often give a little more than their marking, and a voltmeter that reads high from a zero error moves the whole line to the right.",
  "experiments.ohms-law.check.shift.precaution":
    "Check that both meters read zero before you connect them.",
  "experiments.ohms-law.check.spread":
    "Your points spread either side of your line by about {times} times what the meters' least counts give.",
  "experiments.ohms-law.check.spread.precaution":
    "Read the ammeter and the voltmeter square-on with their needles still, and open the key as soon as each reading is taken, so the cell does not run down.",
  "experiments.ohms-law.check.result":
    "From your line: E = {E} V and r = {r} Ω. Lab data is not marked.",
  "experiments.ohms-law.check.result.none":
    "Your line does not slope down, so it gives no E or r. Lab data is not marked.",
  // Watch both in Review (FixExperiment board): the student's way beside the right way.
  "experiments.ohms-law.watch.key.yours":
    "The key left closed for {seconds} s: the cells ran down by {millivolts} mV.",
  "experiments.ohms-law.watch.key.right": "The key opened as soon as the reading was taken.",
} as const;
