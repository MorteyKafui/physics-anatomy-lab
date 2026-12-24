// The lamps: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.lamps.apparatus.title": "The battery, the lamps and the meters",
  "sim.tour.lamps.apparatus.text":
    "A battery lights small lamps. Press a lamp to unscrew it, and press again to put it back. Beside the bench is the same circuit with its voltage drawn as height.",
  "sim.tour.lamps.change.title": "Lamps, joining and cells",
  "sim.tour.lamps.change.text":
    "Add lamps, join them in four ways, open the switch, and choose how many cells the battery has and how worn they are.",
  "sim.tour.lamps.see.title": "See the charge and the voltage",
  "sim.tour.lamps.see.text":
    "Under the stage, show the moving charge, or clip a voltmeter across the first lamp or the battery. Here you can put a letter on each part.",
  "sim.tour.lamps.time.title": "Pause the charge",
  "sim.tour.lamps.time.text": "Pause to count the dots on each path: more dots, more charge.",
  "sim.tour.lamps.graph.title": "One lamp's current and voltage",
  "sim.tour.lamps.graph.text":
    "The line is one lamp's current for each voltage across it; the red point is your lamp. The other graphs show its resistance, and how much the battery gives.",

  "lp.name": "Lamps in series and parallel",
  "lp.on": "on a circuit board",
  "lp.question": "Why do some lamps go dim when you add another?",
  "lp.lead":
    "A battery pushes charge round a circuit. Lamps in one loop have to share the push, so each is dimmer. Side by side, each lamp has the whole push to itself.",
  "lp.watch.lamp": "% of full brightness, lamp {n}",
  "lp.watch": "% of full brightness",
  "lp.part.battery": "Battery of 1.5 V cells",
  "lp.part.lamps": "Lamps marked 6 V, 0.06 A",
  "lp.part.ammeter": "Ammeter: the current from the battery",
  "lp.part.voltmeter": "Voltmeter, across lamp 1 or the battery",
  "lp.part.switch": "Switch",
  "lp.lamps": "Lamps",
  "lp.join": "How they are joined",
  "lp.join.series": "In series",
  "lp.join.parallel": "In parallel",
  "lp.join.then": "One, then two side by side",
  "lp.join.beside": "Two in a row, beside one",
  "lp.join.then.note": "All the current goes through lamp 1, then it splits between 2 and 3",
  "lp.join.beside.note": "Lamps 1 and 2 share one path; lamp 3 has its own",
  "lp.join.one": "With one lamp there is no difference",
  "lp.join.series.note": "One loop, through every lamp in turn",
  "lp.join.parallel.note": "Side by side, each lamp on its own path",
  "lp.cells": "Cells in the battery",
  "lp.cells.note": "{v} V in all",
  "lp.inside": "Inside each cell, its own resistance, r",
  "lp.inside.note": "About 0.25 Ω when fresh. It climbs as the cell wears out",
  "lp.probe": "Voltmeter across",
  "lp.probe.lamp": "Lamp 1",
  "lp.probe.battery": "The battery",
  "lp.switch": "Open or close the switch",
  "lp.unscrew": "Unscrew or refit lamp 1",
  "lp.unit.lamps": "lamps",
  "lp.unit.cells": "cells",
  "lp.unit.v": "V",
  "lp.unit.vName": "volts",
  "lp.unit.ohm": "Ω",
  "lp.unit.ohmName": "ohms",
  "lp.unit.ma": "mA",
  "lp.tool.charge": "Moving charge",
  "lp.tool.charge.does":
    "Shows the charge going round: faster dots, or more of them, for more current.",
  "lp.tool.voltmeter": "Voltmeter",
  "lp.tool.voltmeter.does": "Clips a voltmeter across lamp 1, or the battery.",
  "lp.layer.labels": "Labels on the parts",
  "lp.in.title": "Voltage as height",
  "lp.in.volts": "{v} V",
  "lp.in.amps": "{i} mA",
  "lp.in.lamp": "Lamp {n}",
  "lp.in.battery": "Battery",
  "lp.in.gap": "out",
  "lp.read.main": "Current from the battery, I",
  "lp.read.battery": "Voltage across the battery",
  "lp.read.volts": "Voltage across lamp {n}, V",
  "lp.read.amps": "Current through lamp {n}",
  "lp.read.ohms": "Lamp {n}'s resistance, V/I",
  "lp.read.power": "Power of lamp {n}, P = IV",
  "lp.read.total": "All the lamps together, R",
  "lp.read.heat": "Its filament's temperature",
  "lp.read.kind": "The circuit",
  "lp.read.none": "none",
  "lp.read.cold": "room temperature",
  "lp.read.kind.one": "One lamp has the whole voltage",
  "lp.read.kind.series": "The lamps share the voltage; the current is the same in each",
  "lp.read.kind.parallel": "Each lamp has the whole voltage; the currents add up",
  "lp.read.kind.then": "Lamp 1 takes all the current; the other two share it",
  "lp.read.kind.beside": "Lamps 1 and 2 share the voltage; lamp 3 has all of it",
  "lp.read.kind.open": "The path is broken, so no charge flows",
  "lp.time.slowed": "The dots show how much charge passes, not how fast one electron moves.",
  "lp.current.name": "Current",
  "lp.current.title": "One lamp's current",
  "lp.current.x": "Voltage across the lamp, V (V)",
  "lp.current.y": "Current, I (mA)",
  "lp.current.caption": "Not a straight line: a hotter filament resists more",
  "lp.current.label": "One lamp's current against its voltage. At {v} V it is {i} mA",
  "lp.ohms.name": "Resistance",
  "lp.ohms.title": "One lamp's resistance",
  "lp.ohms.y": "Resistance, V/I (Ω)",
  "lp.ohms.caption": "It rises as the filament heats up",
  "lp.ohms.label": "One lamp's resistance against its voltage. At {v} V it is {r} ohms",
  "lp.ohms.none": "One lamp's resistance against its voltage. No lamp is in its holder",
  "lp.battery.name": "From the battery",
  "lp.battery.title": "What the battery gives",
  "lp.battery.x": "Number of lamps",
  "lp.battery.y": "Current from the battery (mA)",
  "lp.battery.up": "Side by side, each lamp added takes its own current",
  "lp.battery.down": "In one loop, each lamp added makes it harder to get round",
  "lp.battery.label": "Current from the battery against the number of lamps. With {n} it is {i} mA",
  "lp.try.row": "Add a second lamp to the loop. Guess first: how bright will each be?",
  "lp.try.row.why":
    "Much dimmer than half: {light}% of full brightness. The {n} lamps share the battery's push, so each has only {v} V, and a cooler filament gives far less light.",
  "lp.try.loop": "With the lamps in series, unscrew one. What happens to the rest?",
  "lp.try.loop.why":
    "They all go out. There is only one path, and it is broken. This is how a switch works, and why one broken lamp puts out an old string of lights.",
  "lp.try.side": "Now light two or more lamps, each as bright as one alone.",
  "lp.try.side.why":
    "In parallel each lamp is joined straight to the battery and has {v} V. The battery pays for it: it now gives {i} mA. The lights in a house are joined like this.",
  "lp.try.branch": "With the lamps in parallel, unscrew one. What happens to the rest?",
  "lp.try.branch.why":
    "They stay lit. Each lamp has a path of its own, so a break in one does not stop the others.",
  "lp.try.half": "Halve the number of cells. Does each lamp's current halve too?",
  "lp.try.half.why":
    "No: it went from {from} mA to {to} mA, more than half. The filament is cooler, and a cooler filament resists less. So a lamp does not follow Ohm's law.",
  "lp.try.mixed": "Light three lamps so that one is much brighter than the other two.",
  "lp.try.mixed.why":
    "Lamp 1 carries all of the current, {one} mA, and then it splits: {two} mA for each of the others. So lamp 1 gives {light}% of its full light and they give {dim}%.",
  "lp.try.worn":
    "Put three lamps in parallel. Then wear the battery out: raise the resistance inside each cell to 3 Ω or more. Why do they all go dimmer now?",
  "lp.try.worn.why":
    "Three lamps take three times the current, and all of it goes through the battery too. A worn battery keeps more of its own push: {v} V reaches the lamps, where one lamp alone would have {alone} V. Car headlamps dim for the same reason when the engine is started.",
  "lp.formula.emf":
    "With no current, nothing is lost inside the battery. So the voltage across its ends is all of its push, its e.m.f., E.",
  "lp.formula.current":
    "The current is the battery's e.m.f. divided by all the resistance in its way: the lamps', R, and its own, r.",
  "lp.formula.power":
    "The power of lamp {n}, how much energy it turns to heat and light each second: its current times its voltage.",
  "lp.row.battery": "Battery, from its e.m.f. to what is left across its ends",
  "lp.row.lost": "{v} V lost inside",
  "lp.row.lamp": "Lamp {n}, now {r} Ω",
  "lp.row.light": "{light}% light",
  "lp.row.power": "Power given to all the lamps",
  "lp.is.one.title": "One lamp has the battery to itself",
  "lp.is.one.says": "The lamp's resistance is its voltage divided by its current.",
  "lp.is.one.why":
    "There is one path, with one lamp in it, so it gets everything but the little that is lost inside the battery.",
  "lp.is.series.title": "One loop: the lamps are in series",
  "lp.is.series.says":
    "In series the resistances add up, so each lamp makes it harder to get round.",
  "lp.is.series.why":
    "The same current goes through every lamp, one after another. The voltage is shared between them, so each is dimmer than it would be alone.",
  "lp.is.parallel.title": "A path for each: the lamps are in parallel",
  "lp.is.parallel.says":
    "In parallel, add one divided by each resistance, then divide one by that. The answer is smaller than any of them, because every path makes it easier.",
  "lp.is.parallel.why":
    "Each lamp is joined straight to the battery, so each has the whole voltage. The battery gives each its own current, and they add up.",
  "lp.is.then.title": "Mixed: lamp 1, then two side by side",
  "lp.is.then.says":
    "Work out the two side by side first: multiply them, and divide by their sum. Then add lamp 1, which is in series with that.",
  "lp.is.then.why":
    "All the current goes through lamp 1, and then it splits. Lamps 2 and 3 have half each, so they are dimmer. They also share one voltage, so lamp 1 is left with most of it.",
  "lp.is.beside.title": "Mixed: two in a row, beside a third",
  "lp.is.beside.says":
    "Add the two in a row first. Then they are side by side with lamp 3: multiply, and divide by the sum.",
  "lp.is.beside.why":
    "Lamp 3 is joined straight to the battery, so it has the whole voltage. Lamps 1 and 2 have to share it between them, so they are dimmer.",
  "lp.is.none.title": "The path is broken, so nothing flows",
  "lp.is.none.why":
    "There is a gap where a lamp should be. Charge cannot cross it, so there is no current anywhere on that path.",
  "lp.is.none.open":
    "The switch is open. Every path starts at it, so no lamp has any current. This is how to read a battery's e.m.f.: put the voltmeter across the battery while nothing flows.",
  "lp.puzzle.brightest": "Guess: which lamp is brightest?",
  "lp.puzzle.brightest.ask":
    "The switch is open. Lamp 1 is next to the battery, and after it lamps 2 and 3 are side by side. All three are the same. When the switch closes, which is brightest?",
  "lp.puzzle.brightest.first": "Lamp 1",
  "lp.puzzle.brightest.same": "All the same",
  "lp.puzzle.brightest.pair": "Lamps 2 and 3",
  "lp.puzzle.brightest.why":
    "All the current has to go through lamp 1. Then it splits in two, so lamps 2 and 3 get half each. It is not used up on the way: it is only shared.",
  "lp.puzzle.without": "Guess: unscrew one of the pair",
  "lp.puzzle.without.ask":
    "Lamps 2 and 3 are side by side, after lamp 1. Lamp 3 will be unscrewed. What will lamp 2 do?",
  "lp.puzzle.without.out": "Go out",
  "lp.puzzle.without.dimmer": "Get dimmer",
  "lp.puzzle.without.brighter": "Get brighter",
  "lp.puzzle.without.why":
    "Lamp 2 now has all of the current instead of half of it, so it is brighter. But there is one path fewer, so the battery gives less in all, and lamp 1 is dimmer. The two are now in one loop, and just as bright as each other.",
  "lp.puzzle.worn": "Find a worn battery's own resistance",
  "lp.puzzle.worn.ask":
    "This battery of four cells has been used for months. Find the resistance inside the whole battery, to within 1 Ω. You will need the switch, the voltmeter and the ammeter.",
  "lp.puzzle.worn.label": "Resistance inside the battery, r",
  "lp.puzzle.worn.hint.open":
    "Pick up the voltmeter, across the battery. Open the switch and read it: that is the battery's e.m.f., E.",
  "lp.puzzle.worn.hint.closed":
    "Now close the switch. The voltmeter drops to V, because some voltage is lost inside the battery. Read the current, I, on the ammeter too.",
  "lp.puzzle.worn.hint.all":
    "The voltage lost is E − V, and all the current goes through the battery: r = (E − V) ÷ I. Turn the ammeter's mA into A first, by dividing by 1000.",
  "lp.puzzle.worn.why":
    "With the switch open the voltmeter shows the e.m.f., E. Closed, it shows V, and (E − V) ÷ I is what is inside: {r} Ω. The lamp would be brighter with fresh cells.",
  "lp.walk.lead":
    "The label says 6 V and 0.06 A, so the lamp's resistance is 100 Ω. Ohm's law takes it to stay at 100 Ω. Turn the voltage down and see if it does.",
  "lp.walk.label": "Voltage across one lamp",
  "lp.walk.formula": "By Ohm's law, V ÷ 100 Ω",
  "lp.walk.full": "What the lamp takes",
  "lp.walk.step": "1 mA, the last figure on the ammeter",
  "lp.walk.steps": "steps of the ammeter",
  "lp.walk.cooler": "The filament is cooler, and resists less",
  "lp.walk.cooler.words":
    "It is at {kelvin} K instead of 2300 K, so its resistance is {ohms} Ω, not 100 Ω, and more current flows.",
  "lp.walk.room": "The room warms the filament",
  "lp.walk.room.words":
    "A room at {kelvin} K sends back a little heat. That changes the current by {ma} mA.",
  "lp.walk.try":
    "Open Where the model breaks, and turn the voltage down until Ohm's law is wrong by a step of the ammeter.",
  "lp.walk.try.why":
    "The edge is {edge}. A metal wire kept at one temperature does follow Ohm's law; a filament does not, because its own current heats it.",
  "lp.why":
    "The battery's voltage is how hard it pushes the charge. In series there is one path: the current is the same everywhere, and the lamps' voltages add up to the battery's. In parallel each lamp is on a path of its own: each has the battery's whole voltage, and the currents add up. A lamp's brightness depends steeply on its voltage, because a hotter filament gives far more light.",
  "lp.figure.label":
    "Lamps in series and parallel. Left and right arrows change the number of cells. Space unscrews the first lamp, or puts it back. Enter opens or closes the switch.",
  "lp.figure.value": "{n} cells in the battery",
  "lp.figure.one": "1 cell in the battery",
  "lp.figure.hint": "Press a lamp to unscrew it, or the switch to open it",
  "lp.readout": "lamp 1: {v} V, battery: {i} mA",
  "lp.said.back": "Lamp {n} is back in its holder.",
  "lp.said.some": "Lamp {n} is out. Still lit: {lit}.",
  "lp.said.opened": "The switch is open, so nothing flows.",
  "lp.said.closed": "The switch is closed.",
  "lp.said.others": "Lamp {n} is out. The others stay lit.",
  "lp.said.dark": "Lamp {n} is out, and no lamp is lit.",
} as const;

addMessages(words);
