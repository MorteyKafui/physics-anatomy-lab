// Gas in a syringe: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.gas-syringe.apparatus.title": "The syringe, the gauge and the heater",
  "sim.tour.gas-syringe.apparatus.text":
    "A gas is shut in a glass syringe. Drag the plunger, or use the arrow keys, and watch the gauge. Beside it is the inside of the syringe, with its molecules slowed down.",
  "sim.tour.gas-syringe.change.title": "Which gas, how much, and how hot",
  "sim.tour.gas-syringe.change.text":
    "Choose what to keep the same and which gas is shut in. Then change the space, the temperature or the amount of gas. With the pressure kept, the plunger slides by itself. What happens works it all out with your numbers.",
  "sim.tour.gas-syringe.see.title": "See the blows",
  "sim.tour.gas-syringe.see.text":
    "Under the stage, show each molecule's blow on the plunger, and count them for a few seconds. Here you can put a letter on each part.",
  "sim.tour.gas-syringe.time.title": "Pause the molecules",
  "sim.tour.gas-syringe.time.text":
    "Molecules go far too fast to follow, so here they are always slowed. Pause to count them.",
  "sim.tour.gas-syringe.graph.title": "Pressure against volume",
  "sim.tour.gas-syringe.graph.text":
    "The line is the pressure for each volume; the red point is your syringe. The other graphs make it a straight line, and show how the pressure rises with temperature.",

  "gs.name": "Gas in a syringe",
  "gs.on": "with a pressure gauge",
  "gs.question": "Why does squeezed air push back?",
  "gs.lead":
    "Air is molecules flying about. Each one that hits the plunger gives it a tiny push. Squeeze them into less space and they hit it more often, so the pressure rises.",
  "gs.watch": "kPa of pressure",
  "gs.part.syringe": "Glass syringe in a water jacket",
  "gs.part.plunger": "Plunger",
  "gs.part.gauge": "Pressure gauge, from 0 to 400 kPa",
  "gs.part.heater": "Heater for the water",
  "gs.volume": "Space for the gas, V",
  "gs.volume.note": "Move the plunger, and wait for the gas to settle",
  "gs.volume.slides":
    "The plunger slides by itself to keep {kpa} kPa. Move it, and it no longer does",
  "gs.celsius.unsaid": "An ordinary thermometer: 0 is melting ice, 100 is boiling water",
  "gs.celsius.out": "At {c} °C the plunger is as far out as it goes",
  "gs.celsius.in": "At {c} °C the plunger is as far in as it goes",
  "gs.celsius": "Temperature of the water and the gas",
  "gs.celsius.note": "{k} K, counted from absolute zero",
  "gs.air": "Gas shut in",
  "gs.air.note": "Measured by the space it takes up in the room",
  "gs.air.bag": "From a bag at the room's pressure, by the space it takes up there",
  "gs.gas": "Which gas",
  "gs.gas.helium": "Helium",
  "gs.gas.air": "Air",
  "gs.gas.co2": "Carbon dioxide",
  "gs.gas.neon": "Neon",
  "gs.gas.oxygen": "Oxygen",
  "gs.gas.argon": "Argon",
  "gs.gas.note": "6 × 10²³ of its molecules, one mole, have a mass of {g} g",
  "gs.tap": "Open the tap",
  "gs.unit.ml": "ml",
  "gs.unit.mlName": "millilitres",
  "gs.unit.c": "°C",
  "gs.unit.cName": "degrees Celsius",
  "gs.unit.gmol": "g",
  "gs.unit.gmolName": "grams",
  "gs.unit.s": "s",
  "gs.unit.sName": "seconds",
  "gs.unit.kpa": "kPa",
  "gs.tool.hits": "Blows on the plunger",
  "gs.tool.hits.does": "Marks each molecule's blow on the plunger. Together they are the pressure.",
  "gs.layer.labels": "Labels on the parts",
  "gs.in.title": "Inside the syringe: {gas}",
  "gs.in.unnamed": "Inside the syringe",
  "gs.in.asAir": "air",
  "gs.in.dots": "Each dot stands for 10¹⁹ molecules",
  "gs.in.speeds": "How fast they go",
  "gs.in.count": "Count the blows for",
  "gs.in.countShort": "Count for",
  "gs.in.seconds": "{n} s",
  "gs.in.counting": "{n} so far",
  "gs.in.counted": "{n} blows in {s} s",
  "gs.in.before": "before: {n} in {s} s",
  "gs.in.average": "average {v} m/s",
  "gs.in.axis": "m/s",
  "gs.read.pressure": "Pressure, p = nRT/V",
  "gs.read.kelvin": "Temperature, T",
  "gs.read.amount": "Amount of gas, n",
  "gs.read.molecules": "Molecules",
  "gs.read.count": "{n} × 10²¹",
  "gs.read.product": "Pressure × volume, pV",
  "gs.read.molar": "Mass of a mole of it, M",
  "gs.read.speed": "Molecules' average speed",
  "gs.time.slowed":
    "Drawn 10,000 times slower than molecules really go. They also bump into each other, which is not drawn.",
  "gs.boyle.name": "Volume",
  "gs.boyle.title": "Pressure against volume",
  "gs.boyle.x": "Volume, V (ml)",
  "gs.boyle.y": "Pressure, p (kPa)",
  "gs.boyle.caption": "Half the space, twice the pressure",
  "gs.boyle.label": "Pressure against volume. At {x} ml it is {y} kPa",
  "gs.inverse.name": "1/volume",
  "gs.inverse.title": "Pressure against 1/volume",
  "gs.inverse.x": "1/V (1/ml)",
  "gs.inverse.caption": "A straight line through zero: pV stays the same",
  "gs.inverse.label":
    "Pressure against one over the volume, a straight line through zero. At {x} it is {y} kPa",
  "gs.warm.name": "Temperature",
  "gs.warm.title": "Pressure against temperature",
  "gs.warm.x": "Temperature (°C)",
  "gs.warm.caption": "It points to no pressure at all at −273 °C: absolute zero",
  "gs.warm.label": "Pressure against temperature. At {x} degrees Celsius it is {y} kPa",
  "gs.spread.name": "Expansion",
  "gs.spread.title": "Volume against temperature",
  "gs.spread.caption": "At one pressure it too points to −273 °C",
  "gs.spread.label":
    "Volume against temperature at one pressure. At {x} degrees Celsius it is {y} ml",
  "gs.speed.name": "Speed",
  "gs.speed.title": "How fast the molecules go",
  "gs.speed.y": "Average speed (m/s)",
  "gs.speed.caption": "Four times the kelvins, twice the speed",
  "gs.speed.label":
    "The molecules' average speed against temperature, a curve that starts at absolute zero. At {x} degrees Celsius it is {y} metres per second",
  "gs.case": "What to keep the same",
  "gs.case.boyle": "The temperature",
  "gs.case.charles": "The pressure",
  "gs.case.pressure": "The space",
  "gs.case.free": "Nothing",
  "gs.case.boyle.title": "Boyle's law: the temperature is kept",
  "gs.case.charles.title": "Charles's law: the pressure is kept",
  "gs.case.pressure.title": "The pressure law: the space is kept",
  "gs.case.free.title": "The gas law, with everything free to change",
  "gs.case.boyle.why":
    "Push the plunger. The molecules go no faster, but in less space they reach it more often. Half the space means twice the blows, and twice the pressure.",
  "gs.case.charles.why":
    "Warm the water. The molecules hit harder, so they push the plunger back until they are spread out enough for the pressure to be what it was. The space grows in step with the kelvins.",
  "gs.case.pressure.why":
    "Warm the water with the plunger held. The molecules go faster, so they hit harder and more often. The pressure grows in step with the kelvins.",
  "gs.case.free.why":
    "All three laws are parts of one. The pressure goes up with more gas and with more kelvins, and down with more space.",
  "gs.formula.boyle":
    "While the temperature is kept, pressure times volume stays the same. 1 is where you started, 2 is now.",
  "gs.formula.charles":
    "While the pressure is kept, volume divided by kelvins stays the same. 1 is where you started, 2 is now.",
  "gs.formula.pressure":
    "While the space is kept, pressure divided by kelvins stays the same. 1 is where you started, 2 is now.",
  "gs.formula.ideal":
    "All of it in one: the amount of gas (here in millimoles), times 8.314, times the kelvins, divided by the volume in millilitres",
  "gs.formula.speed":
    "How fast the molecules go on average: more with more kelvins, and less the heavier they are. M is the mass of a mole of the gas, in kilograms.",
  "gs.row.volume": "Space, V",
  "gs.row.kelvin": "Temperature, T",
  "gs.row.pressure": "Pressure, p",
  "gs.row.amount": "Amount of gas, n",
  "gs.row.speed": "Molecules' average speed, v",
  "gs.row.same": "kept the same",
  "gs.row.more": "more",
  "gs.row.less": "less",

  "gs.puzzle.zero": "Find the coldest anything can be",
  "gs.puzzle.zero.ask":
    "Cool a gas and its pressure falls. Work out the temperature at which it would have none at all. The heater cannot go there, but two readings can point to it.",
  "gs.puzzle.zero.label": "Temperature of no pressure",
  "gs.puzzle.zero.hint.read":
    "Leave the plunger alone. Read the pressure at 0 °C and again at 90 °C: far apart is best.",
  "gs.puzzle.zero.hint.slope":
    "The pressure rises by the same amount for each degree. Take one pressure from the other and divide by 90 to find how much.",
  "gs.puzzle.zero.hint.all":
    "Divide the pressure at 0 °C by its rise for each degree. That is how many degrees below 0 °C it runs out. Put a minus sign in front.",
  "gs.puzzle.zero.why":
    "Its exact value is −273.15 °C. Every gas points to the same place, however much there is of it. The Kelvin scale starts there: 0 K is absolute zero.",
  "gs.puzzle.twice": "Twice the degrees",
  "gs.puzzle.twice.ask":
    "The air is at 20 °C, and the plunger is held where it is. The water will be warmed to 40 °C, which is twice the number. What will the pressure do?",
  "gs.puzzle.twice.same": "Stay the same",
  "gs.puzzle.twice.little": "Rise a little",
  "gs.puzzle.twice.double": "Double",
  "gs.puzzle.twice.why":
    "It rises by only 7%. 0 °C is just where ice melts, so 40 °C is not twice as hot as 20 °C. Counted from absolute zero, it went from 293 K to 313 K. To double, it would have to reach 313 °C.",

  "gs.puzzle.which": "Which gas is it?",
  "gs.puzzle.which.ask":
    "Somebody has filled the syringe with one gas and left no label. The gauge cannot tell you: every gas pushes alike. But the molecules give it away. What is the mass of a mole of it?",
  "gs.puzzle.which.label": "Mass of a mole, M",
  "gs.puzzle.which.hint.read":
    "Look at how fast they go, inside the syringe. The dashed line is air at the same temperature. Slower than air means heavier, and faster means lighter.",
  "gs.puzzle.which.hint.why":
    "At one temperature every gas has the same energy in each molecule. So four times the mass goes with half the speed. Air's mole is 29 g.",
  "gs.puzzle.which.hint.all":
    "M = 8 × 8.314 × {T} ÷ (3.142 × v × v), with v the average speed. That is in kilograms: multiply by 1000 for grams.",
  "gs.puzzle.which.why":
    "At {T} K an average of {v} m/s means {M} g in a mole. This is {gas}. Tables of the elements give the mass of a mole of each, so its mass gives a gas its name.",

  "gs.try.double": "Push the plunger until the pressure is twice what it is now.",
  "gs.try.double.why":
    "From {from} ml to {to} ml: half the space. The same molecules hit the plunger twice as often. This is Boyle's law: pV stays the same.",
  "gs.try.heat": "Raise the pressure without moving the plunger or adding air.",
  "gs.try.heat.why":
    "From {p0} to {p1} kPa. Hotter molecules go faster, so they hit harder and more often. Pressure goes up in step with the temperature in kelvin, from {k0} K to {k1} K.",
  "gs.try.same":
    "Make the air at least 30 degrees hotter than it was, but at the same pressure as before.",
  "gs.try.same.why":
    "The pressure is {kpa} kPa again, and the air has spread from {from} ml to {to} ml. A plunger free to slide does this by itself: heated gas expands. This is Charles's law.",
  "gs.try.less":
    "Halve the air shut in, with the plunger and the temperature left alone. What does the gauge do?",
  "gs.try.less.why":
    "It halves too, from {from} to {to} kPa. Half as many molecules make half as many blows.",
  "gs.try.swap":
    "Change the gas and nothing else. What does the gauge do, and what do the molecules do?",
  "gs.try.swap.why":
    "The gauge still shows {kpa} kPa. {was} molecules go at {v0} m/s on average, and {now} molecules at {v1} m/s. Light ones hit more often and heavy ones hit harder, and it comes out exactly the same. So pV = nRT is for any gas.",
  "gs.walk.lead":
    "pV stays the same only if the temperature does. Pushing the plunger does work on the air and warms it, and the heat needs time to leave through the glass.",
  "gs.walk.label": "Time taken to push the plunger to half the space",
  "gs.walk.formula": "By Boyle's law, twice the pressure",
  "gs.walk.full": "What the gauge shows as it stops",
  "gs.walk.step": "one 10 kPa mark on the gauge",
  "gs.walk.steps": "marks on the gauge",
  "gs.walk.warm": "The air warms as it is squeezed",
  "gs.walk.warm.words":
    "It is {rise} degrees warmer as the plunger stops, which adds {kpa} kPa. Wait, and the gauge falls back.",
  "gs.walk.pull": "The molecules pull on each other and take up room",
  "gs.walk.pull.words":
    "At this pressure they hardly notice each other. That changes it by {kpa} kPa.",
  "gs.walk.try":
    "Open Where the model breaks, and push faster until Boyle's law is wrong by a mark on the gauge.",
  "gs.walk.try.why":
    "The edge is {edge}. So in the laboratory you push slowly and wait before each reading. A bicycle pump gets hot, and a diesel engine lights its fuel, for the same reason.",
  "gs.why":
    "The pressure is the steady push of countless blows. It depends on how crowded the molecules are, n/V, and on how hard and how often each one hits, which goes with the temperature counted from absolute zero, T. Together: pV = nRT. Half the volume doubles the pressure; half the air halves it; and a gas heated from 300 K to 330 K gains a tenth.",
  "gs.figure.label":
    "Gas in a syringe. Left and right arrows push and pull the plunger. Space opens the tap for a moment.",
  "gs.figure.value": "{ml} millilitres, {kpa} kilopascals",
  "gs.figure.hint": "Drag the plunger in or out",
  "gs.readout": "{v} ml, {c} °C, {p} kPa",
  "gs.said.in": "Gas came in until the gauge showed the room's pressure, {kpa} kPa.",
  "gs.said.out": "Gas went out until the gauge showed the room's pressure, {kpa} kPa.",
  "gs.said.same": "It was already at the room's pressure, so nothing moved.",
} as const;

addMessages(words);
