// The Ohm's law and potentiometer experiment's Introduction (LabRoom board).
import { addMessages } from "../index";

export const words = {
  "intro.ohms-law.ask.title": "Why does a torch cell sag when it works hard?",
  "intro.ohms-law.ask.text":
    "A cell has to push its current through itself as well as through the wire. Some of its voltage is used up inside, so less of it reaches the terminals.",
  "intro.ohms-law.ask.do":
    "You will draw more and more current, read the current I and the voltage V each time, and draw one graph. It gives the cells' full voltage, E, and the resistance hidden inside them, r.",
  "intro.ohms-law.ask.matters":
    "It is why a car's headlamps dim while the engine starts. The starter takes a very large current, and the battery loses voltage inside itself.",
  "intro.ohms-law.ask.know":
    "How to read a needle on a scale. Everything else is explained as you go.",
  "intro.ohms-law.try.title": "More current, less voltage",
  "intro.ohms-law.try.text":
    "The jockey is the contact that presses on the long wire. Move it further from the end P and the current has less wire to pass through. Watch the two needles.",
  "intro.ohms-law.try.jockey": "Place on the wire, PJ",
  "intro.ohms-law.try.current": "Current, I",
  "intro.ohms-law.try.voltage": "Voltage across the cells, V",
  "intro.ohms-law.try.note.any":
    "The needles move against each other: as the current rises, the voltage falls. I against V is a straight line that slopes down, and straight lines are easy to read.",
  "intro.ohms-law.try.more":
    "The line meets the V axis where no current flows. That voltage is E, all of it.",
  "intro.ohms-law.bench":
    "The circuit, joined up, with the jockey pressed {pj} cm from P. The ammeter shows {current} A and the voltmeter {voltage} V.",
  "intro.ohms-law.plan.build": "Join the parts with leads, one loop at a time",
  "intro.ohms-law.plan.measure": "Read I and V with the jockey lifted, then at five places",
  "intro.ohms-law.plan.tabulate": "Write the pairs of readings in a table",
  "intro.ohms-law.plan.plot": "Plot I against V and draw one line",
  "intro.ohms-law.plan.analyse": "Get r from the slope and E from the V axis",
  "intro.ohms-law.plan.report": "Say what you found, then write it up",
  "intro.ohms-law.word.emf": "E.m.f., E",
  "intro.ohms-law.word.emf.means": "the full voltage of a cell, when no current flows.",
  "intro.ohms-law.word.internal": "Internal resistance, r",
  "intro.ohms-law.word.internal.means": "the resistance inside the cell itself.",
  "intro.ohms-law.word.terminal": "Terminal p.d., V",
  "intro.ohms-law.word.terminal.means": "the voltage left at the cell's two ends.",
} as const;

addMessages(words);
