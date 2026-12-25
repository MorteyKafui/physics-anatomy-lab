// Ice to steam: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.ice-to-steam.apparatus.title": "Ice, a heater and a thermometer",
  "sim.tour.ice-to-steam.apparatus.text":
    "Ice cubes in a beaker stand on a heater. The box on the left shows the heater's power and the energy it has given, and the one on the right the temperature. Beside the bench are a few of the molecules, magnified.",
  "sim.tour.ice-to-steam.change.title": "Heater, ice and beaker",
  "sim.tour.ice-to-steam.change.text":
    "Change the power, how much ice there is and how cold it starts. Wrap the beaker up to keep the heat in. The formulas with your numbers are under them.",
  "sim.tour.ice-to-steam.see.title": "More to see",
  "sim.tour.ice-to-steam.see.text":
    "Show or hide the molecules under the stage. Here you can put a letter on each part.",
  "sim.tour.ice-to-steam.time.title": "Minutes go by in seconds",
  "sim.tour.ice-to-steam.time.text":
    "Boiling water away takes a long time, so here 1, 5 or 20 minutes go by each second.",
  "sim.tour.ice-to-steam.graph.title": "The heating curve",
  "sim.tour.ice-to-steam.graph.text":
    "The temperature draws itself, beside what the textbook's formulas say. The next graph shows where all the heat has gone.",

  "is.name": "Ice to steam",
  "is.on": "where the heat goes",
  "is.question": "Why does boiling water never get hotter?",
  "is.lead":
    "Keep heating ice and it warms, then stops at 0 °C until all of it has melted. Water warms, then stops at 100 °C. The heat goes in all the time. While the temperature stands still, it is pulling the molecules apart.",
  "is.watch": "min until it boils",
  "is.watch.never": "°C, and never hotter",
  "is.never": "never",
  "is.unit.w": "watts",
  "is.unit.g": "grams",
  "is.unit.c": "degrees Celsius",
  "is.time.axis": "Time (min)",
  "is.time.note": "One minute goes by each second.",
  "is.rate.one": "1 min/s",
  "is.rate.five": "5 min/s",
  "is.rate.twenty": "20 min/s",

  "is.power": "Power of the heater, P",
  "is.power.never": "Too weak to boil it. The water stops at {t}",
  "is.mass": "Ice, m",
  "is.start": "The ice starts at",
  "is.beaker": "The beaker",
  "is.beaker.bare": "Open",
  "is.beaker.lagged": "Wrapped, lid on",
  "is.beaker.note": "At 100 °C it loses {w} W to the room",
  "is.run.release": "Switch the heater on",
  "is.run.hold": "Start again with ice",
  "is.run.said": "The heater is on.",
  "is.run.end.gone": "All of the water has boiled away, so the heater is switched off.",
  "is.run.end.never": "It has stopped at {t}. The room takes all the heat that the heater gives.",
  "is.hint": "Drag the dial to change the heater's power",

  "is.tool.molecules": "Molecules",
  "is.tool.molecules.does": "A few of the water's molecules, magnified",
  "is.layer.labels": "Letters on the parts",
  "is.part.supply": "Supply for the heater, which shows power and energy",
  "is.part.heater": "Heater",
  "is.part.beaker": "Beaker of ice",
  "is.part.thermometer": "Thermometer and its probe",
  "is.part.stand": "Stand that holds the probe",
  "is.figure.label":
    "Ice in a glass beaker on a heater of {p} W, with a thermometer in it. The ice starts at {t}",
  "is.in.title": "A few of the molecules",
  "is.in.reads": "{t}: ice {i} g, water {w} g, steam {s} g",
  "is.in.ice": "Ice",
  "is.in.water": "Water",
  "is.in.steam": "Steam",
  "is.in.label":
    "A few molecules, magnified. In ice they shake in their places in rows. As it melts they come loose and slide past one another. As it boils they fly off on their own.",

  "is.formula.melt": "To melt all the ice at 0 °C: its mass, times the latent heat, in kJ/kg",
  "is.formula.warm": "To warm the water from 0 °C to 100 °C, with c in kJ for each kg and °C",
  "is.formula.boil": "To boil it all away at 100 °C: nearly seven times as much as to melt it",
  "is.row.book": "To the boil, if no heat were lost",
  "is.row.real": "To the boil, really",
  "is.row.gone": "Until it has all boiled away",
  "is.is.boils": "It boils",
  "is.is.never": "It never gets hotter than {t}",
  "is.why.bare":
    "Colder than the room the beaker takes heat in, and hotter it gives heat out. The hotter it is the more it loses, so the last part of the climb is the slowest.",
  "is.why.lagged":
    "Wrapped up with a lid on, the beaker loses only a fifth as much. It comes to the boil sooner, at the same 100 °C.",
  "is.why.never":
    "As the water gets hotter it loses more heat each second, until it loses all that the heater gives. There it stops.",

  "is.read.melts": "It begins to melt after",
  "is.read.melted": "It has all melted after",
  "is.read.boils": "It boils after",
  "is.read.gone": "It is all gone after",
  "is.read.book": "To the boil, if no heat were lost",
  "is.read.all": "Heat for all of it, from ice to steam",
  "is.read.is": "What it does",

  "is.graph.hottest": "Hottest",
  "is.graph.hottest.title": "The hottest it can get with each heater",
  "is.graph.hottest.x": "Power of the heater (W)",
  "is.graph.hottest.y": "Hottest (°C)",
  "is.graph.hottest.caption":
    "It climbs until the water boils, and then no heater makes it any hotter",
  "is.graph.hottest.label": "With {p} W the water gets to {t}.",
  "is.graph.needs": "Heat",
  "is.graph.needs.title": "Heat to turn ice into steam",
  "is.graph.needs.x": "Ice, m (g)",
  "is.graph.needs.y": "Heat (kJ)",
  "is.graph.needs.caption": "Straight through zero: twice the ice, twice the heat",
  "is.graph.needs.label": "{m} g of ice needs {q} kJ to turn into steam.",

  "is.track.temperature": "Temperature",
  "is.track.temperature.title": "The heating curve",
  "is.track.temperature.y": "Temperature (°C)",
  "is.track.real": "Real",
  "is.track.book": "No heat lost",
  "is.track.temperature.boils":
    "The temperature climbs to 0 °C, stays there while the ice melts, climbs to 100 °C, and stays there while the water boils away.",
  "is.track.temperature.never":
    "The temperature climbs to 0 °C, stays there while the ice melts, then climbs more and more slowly and stops before it boils.",
  "is.track.heat": "Where the heat goes",
  "is.track.heat.title": "Where the heat has gone",
  "is.track.heat.y": "Heat (kJ)",
  "is.track.warming": "Warming",
  "is.track.melting": "Melting",
  "is.track.boiling": "Boiling",
  "is.track.lost": "To the room",
  "is.track.sum": "Given by the heater",
  "is.track.heat.label":
    "The heat has gone into warming, melting and boiling, and some to the room. Together they are what the heater has given.",
  "is.track.grams": "Grams",
  "is.track.grams.title": "Ice, water and steam",
  "is.track.grams.y": "Mass (g)",
  "is.track.grams.label":
    "The ice turns to water and the water to steam. The three together are always the ice there was at first.",

  "is.walk.lead":
    "Q = mcΔθ and Q = mL say how much heat goes into the water. If you divide by the power you get a time, but only if no heat goes anywhere else. Some always goes to the room, and the longer it takes the more that is.",
  "is.walk.label": "Heater under 200 g of ice at −20 °C",
  "is.walk.formula": "Time to boil, if no heat were lost",
  "is.walk.full": "Time to boil in an open beaker",
  "is.walk.step": "half a minute",
  "is.walk.steps": "half minutes",
  "is.walk.room": "The beaker loses heat to the room",
  "is.walk.room.words":
    "By the time it boils {q} kJ has gone to the room, beside the {n} kJ that the water needs. Near 100 °C the room takes {w} W.",
  "is.walk.try": "Make the heater weaker until the time by Q ÷ P is wrong.",
  "is.walk.try.why":
    "Below {edge} the room takes enough to notice. It is why a kettle is powerful and has a lid: not to make the water hotter, but to give the heat less time to get away.",

  "is.try.weak":
    "Switch the heater on and watch the thermometer stop twice. Then find a heater too weak ever to boil the water.",
  "is.try.weak.why":
    "With {p} W it stops at {t}. There it loses heat to the room as fast as the heater gives it, however long you wait.",
  "is.try.wrap":
    "Now make the same weak heater boil the water. Do not touch the heater or the ice.",
  "is.try.wrap.why":
    "Wrapped up, it loses only {w} W at 100 °C, which is less than the {p} W it is given. A lid on a pan does the same.",
  "is.try.twice": "Use twice as much ice. How much longer does it take to boil it all away?",
  "is.try.twice.why":
    "About twice as long: {from} became {to}. Every gram needs the same heat, and most of it is needed at the very end, to boil.",

  "is.puzzle.stronger": "A stronger heater",
  "is.puzzle.stronger.ask":
    "The heater is about to go from 200 W to 400 W. What will happen to the flat part of the curve, where the ice melts?",
  "is.puzzle.stronger.hotter": "It will be at a higher temperature",
  "is.puzzle.stronger.shorter": "It will be shorter, still at 0 °C",
  "is.puzzle.stronger.none": "There will be no flat part",
  "is.puzzle.stronger.why":
    "Ice melts at 0 °C whatever the heater. The same heat is needed, and it comes twice as fast, so the flat part is half as long.",
  "is.puzzle.wrapped": "Wrapped up",
  "is.puzzle.wrapped.ask":
    "The beaker is about to be wrapped up with a lid on. The heater stays at 100 W. How will the water boil?",
  "is.puzzle.wrapped.hotter": "At a higher temperature",
  "is.puzzle.wrapped.sooner": "Sooner, still at 100 °C",
  "is.puzzle.wrapped.later": "Later, still at 100 °C",
  "is.puzzle.wrapped.why":
    "Less heat goes to the room, so more stays in the water. It boils at 100 °C all the same. Only a lid that keeps the steam in, as on a pressure cooker, makes it boil hotter.",
  "is.puzzle.ice": "How much ice?",
  "is.puzzle.ice.ask":
    "Nobody weighed this ice, and the beaker is drawn the same however much there is. The heater is 300 W and the beaker is wrapped up. Use the graph to find the mass.",
  "is.puzzle.ice.label": "Mass of ice, m",
  "is.puzzle.ice.hint.flat":
    "Let it run, then drag along the graph. Find how long the flat part at 0 °C lasts, in minutes.",
  "is.puzzle.ice.hint.heat":
    "All that time the heater gives 300 J each second, and all of it melts ice: 334 J melts 1 g.",
  "is.puzzle.ice.hint.all": "The mass in grams is 300 × 60 × the minutes it is flat, ÷ 334.",
  "is.puzzle.ice.why":
    "It is {m} g. Latent heat is the same for every gram, so the time it takes to melt tells you how many there are.",

  "is.why":
    "Temperature tells how fast molecules move. Heat can do two things: make them move faster, or pull them apart. While ice or water warms, Q = mcΔθ, where c is 2.10 kJ for each kilogram and degree for ice and 4.18 for water. While ice melts at 0 °C or water boils at 100 °C, all the heat goes into parting molecules and the temperature stands still: Q = mL. L is the latent heat, 334 kJ/kg to melt and 2257 kJ/kg to boil. Boiling takes so much more because the molecules must part altogether. It is also why a scald from steam is worse than one from boiling water: the steam gives all that heat back as it turns to water on your skin. Never hold a hand over a boiling beaker.",
} as const;

addMessages(words);
