// The photoelectric effect: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.photoelectric-effect.apparatus.title": "Light on a metal, in a vacuum",
  "sim.tour.photoelectric-effect.apparatus.text":
    "A lamp shines on a metal plate in a glass tube with no air in it. If electrons come off, they cross to the collector, and the meter shows a tiny current. Beside the bench is the space between the plates, magnified.",
  "sim.tour.photoelectric-effect.change.title": "Colour, brightness, volts and metal",
  "sim.tour.photoelectric-effect.change.text":
    "Change the light's wavelength and power, the volts between the plates, and what the plate is made of. The formulas with your numbers are under them.",
  "sim.tour.photoelectric-effect.see.title": "More to see",
  "sim.tour.photoelectric-effect.see.text":
    "Show or hide the photons and electrons under the stage. Here you can put a letter on each part.",
  "sim.tour.photoelectric-effect.time.title": "Far slower than it is",
  "sim.tour.photoelectric-effect.time.text":
    "The electrons cross in millionths of a second, so they are drawn very much slower. You can pause them.",
  "sim.tour.photoelectric-effect.graph.title": "Current, and the volts that stop it",
  "sim.tour.photoelectric-effect.graph.text":
    "See how the current goes with the volts and with the brightness. The third graph is the one that measures Planck's constant.",

  "pe.name": "Photoelectric effect",
  "pe.on": "light that knocks electrons out",
  "pe.question": "Why can dim violet light do what bright red light cannot?",
  "pe.lead":
    "Light can knock electrons out of a metal. It comes in packets, called photons, and one electron takes one photon. A photon of violet light carries more energy than one of red. If one is not enough to get an electron out, more of the same do not help.",
  "pe.watch": "nA of current",
  "pe.none": "none come out",
  "pe.unit.nm": "nanometres",
  "pe.unit.mw": "milliwatts",
  "pe.unit.v": "volts",
  "pe.unit.ev": "electronvolts",
  "pe.time": "Drawn millions of times slower than it is.",

  "pe.wavelength": "Wavelength of the light, λ",
  "pe.wavelength.note": "{light}. Each photon has {e}",
  "pe.light.ultraviolet": "Ultraviolet, which the eye cannot see",
  "pe.light.violet": "Violet",
  "pe.light.blue": "Blue",
  "pe.light.green": "Green",
  "pe.light.yellow": "Yellow",
  "pe.light.orange": "Orange",
  "pe.light.red": "Red",
  "pe.power": "Power of the light",
  "pe.volts": "Collector over plate, V",
  "pe.volts.back": "The collector pushes electrons back",
  "pe.volts.on": "The collector pulls electrons across",
  "pe.volts.none": "The supply neither pushes nor pulls",
  "pe.plate": "The plate, and its work function φ (eV)",
  "pe.plate.potassium": "Potassium, {w}",
  "pe.plate.sodium": "Sodium, {w}",
  "pe.plate.calcium": "Calcium, {w}",
  "pe.plate.zinc": "Zinc, {w}",
  "pe.plate.copper": "Copper, {w}",
  "pe.plate.platinum": "Platinum, {w}",
  "pe.collector": "The collector is made of",
  "pe.collector.same": "The same metal",
  "pe.collector.copper": "Copper",
  "pe.lamp.on": "Switch the lamp on",
  "pe.lamp.off": "Switch the lamp off",
  "pe.hint": "Drag the dial on the supply to change the volts",

  "pe.tool.electrons": "Photons and electrons",
  "pe.tool.electrons.does": "The light arriving, and the electrons it frees",
  "pe.layer.labels": "Letters on the parts",
  "pe.part.lamp": "Lamp, with light of one wavelength",
  "pe.part.tube": "Glass tube with no air in it",
  "pe.part.plate": "Metal plate that the light falls on",
  "pe.part.collector": "Collector, a ring of metal",
  "pe.part.supply": "Supply, with the volts between the plates",
  "pe.part.meter": "Meter for tiny currents, in nanoamperes",
  "pe.figure.label":
    "A lamp shines on a metal plate in a vacuum tube. The light is: {light}. The supply is at {v} and the meter shows {i}",
  "pe.in.title": "Between the plates",
  "pe.in.reads": "V = {v}, I = {i}",
  "pe.in.photon": "One photon has {e}",
  "pe.in.electron": "Electron",
  "pe.in.out": "{e} to get out, φ",
  "pe.in.left": "up to {e} left",
  "pe.in.short": "Not enough: it takes {e} to get out",
  "pe.in.collector": "Collector",
  "pe.in.plate": "Plate",
  "pe.in.label":
    "The space between the plates, magnified. Photons arrive at the plate on the right. {is}. Yellow electrons cross to the collector on the left, and orange ones are turned back.",

  "pe.formula.photon": "A photon's energy, with h in eV and f, the frequency, both by 10¹⁴ Hz",
  "pe.formula.left":
    "What an electron can have left: the photon's energy, less what it takes to get out",
  "pe.formula.short": "Less than nothing is left, so no electron comes out",
  "pe.row.threshold": "Longest wave that frees an electron",
  "pe.row.left": "Most energy an electron has left",
  "pe.row.stops": "Volts that stop every electron, Vₛ",
  "pe.row.stops.formula": "by the plate's φ {v}",
  "pe.is.dark": "The lamp is off",
  "pe.is.none": "No electron comes out",
  "pe.is.all": "Every electron that comes out crosses",
  "pe.is.some": "Only the faster electrons cross",
  "pe.is.stopped": "Electrons come out, but none cross",
  "pe.why.dark": "With no light there are no photons, and nothing comes out of the plate.",
  "pe.why.none":
    "Each photon has less energy than it takes to get an electron out of this metal. Many of them arrive, but an electron takes only one.",
  "pe.why.all":
    "Nothing holds the electrons back, so all that come out arrive. More volts cannot bring more. More light can.",
  "pe.why.some":
    "The electrons do not all leave with the same energy. The slow ones are pushed back to the plate, and the fast ones get across.",
  "pe.why.stopped":
    "Even the fastest electrons do not have the energy to reach the collector. The volts that just do this tell you how much energy they had.",
  "pe.why.copper":
    "The collector is another metal than the plate. Two metals joined by a wire have a voltage between their surfaces, even with the supply at 0 V, and the electrons feel that as well.",

  "pe.read.current": "Current, I",
  "pe.read.photon": "Energy of one photon, hf",
  "pe.read.work": "Work function of the plate, φ",
  "pe.read.left": "Most an electron has left, hf − φ",
  "pe.read.stops": "Stopping voltage, Vₛ",
  "pe.read.formula": "By eVₛ = hf − φ",
  "pe.read.threshold": "Longest wave that frees an electron",
  "pe.read.is": "Now",

  "pe.graph.y": "Current (nA)",
  "pe.graph.none": "No current at all: the photons have too little energy",
  "pe.graph.volts": "Volts",
  "pe.graph.volts.title": "Current at each voltage",
  "pe.graph.volts.x": "Collector over plate, V (V)",
  "pe.graph.volts.caption":
    "Flat once every electron crosses. It falls to nothing at the stopping voltage",
  "pe.graph.volts.label": "At {v} the current is {i}.",
  "pe.graph.power": "Brightness",
  "pe.graph.power.title": "Current for each brightness",
  "pe.graph.power.x": "Power of the light (mW)",
  "pe.graph.power.caption": "Straight through zero: twice the photons, twice the electrons",
  "pe.graph.power.label": "With {p} mW of light the current is {i}.",
  "pe.graph.stops": "Stopping",
  "pe.graph.stops.title": "Stopping voltage for each frequency",
  "pe.graph.stops.x": "Frequency of the light, f (10¹⁴ Hz)",
  "pe.graph.stops.y": "Stopping voltage, Vₛ (V)",
  "pe.graph.stops.caption":
    "Its slope is h ÷ e for every metal. Only where it starts depends on the plate",
  "pe.graph.stops.label": "At {f} × 10¹⁴ Hz it takes {v} to stop the electrons.",

  "pe.walk.lead":
    "eVₛ = hf − φ is in every textbook, with φ for the plate that the light falls on. But the collector is a metal too. If it is not the same metal, there is a voltage between the two surfaces that no meter in the circuit shows.",
  "pe.walk.label": "Work function of the collector, over a sodium plate",
  "pe.walk.formula": "Stopping voltage by the plate's φ",
  "pe.walk.full": "Stopping voltage that is measured",
  "pe.walk.step": "a tenth of a volt",
  "pe.walk.steps": "tenths of a volt",
  "pe.walk.metal": "The collector is another metal",
  "pe.walk.metal.words":
    "Between its surface and the plate's there are {v} V already, which push the electrons back.",
  "pe.walk.try": "Change the metal of the collector until eVₛ = hf − φ gives the wrong volts.",
  "pe.walk.try.why":
    "Past {edge} you would see it. What is really measured is hf less the collector's φ, and the plate's does not come into it. The slope of the graph is still h ÷ e, which is why Millikan could measure h this way.",

  "pe.try.free": "Make the wave shorter until electrons come out. Where does it begin?",
  "pe.try.free.why":
    "Each photon now has {e}, and it takes {w} to get out of this metal. It begins at {nm} nm. A longer wave than that frees none.",
  "pe.try.bright":
    "Go back to light that frees none, and make it as bright as it goes. Does anything come out?",
  "pe.try.bright.why":
    "Nothing. Brighter light has more photons, but each has as little energy as before. If light were only a wave, enough of it would do. This is how Einstein knew that it comes in packets.",
  "pe.try.stop":
    "With electrons coming out, turn the volts down below zero until the meter only just reads 0.0.",
  "pe.try.stop.why":
    "At {v} even the fastest are turned back. They had about {e} when they left. The volts that stop them measure their energy.",
  "pe.try.same":
    "Keep those volts, and make the light at least twice as bright. Does any electron get across now?",
  "pe.try.same.why":
    "Still none. There are twice as many electrons, but not one of them is faster. Their energy depends on the colour, not on the brightness.",

  "pe.puzzle.brighter": "Twice as bright",
  "pe.puzzle.brighter.ask":
    "Violet light is freeing electrons from sodium. It is about to be made twice as bright. What will change?",
  "pe.puzzle.brighter.faster": "The electrons will be faster",
  "pe.puzzle.brighter.more": "There will be more electrons, no faster",
  "pe.puzzle.brighter.both": "There will be more, and faster",
  "pe.puzzle.brighter.why":
    "Twice as bright is twice as many photons, each the same as before. Each electron takes one, so twice as many come out with the same energies.",
  "pe.puzzle.zinc": "Zinc for sodium",
  "pe.puzzle.zinc.ask":
    "Violet light of 400 nm is freeing electrons from sodium. The plate is about to be changed for zinc, which holds its electrons harder. What will come out?",
  "pe.puzzle.zinc.more": "More electrons",
  "pe.puzzle.zinc.fewer": "Fewer electrons, and slower",
  "pe.puzzle.zinc.none": "None at all",
  "pe.puzzle.zinc.why":
    "A photon of 400 nm has 3.10 eV, and zinc needs 4.33 eV. It is not a question of fewer: one photon is enough, or it is not.",
  "pe.puzzle.metal": "What metal is it?",
  "pe.puzzle.metal.ask":
    "The plate is painted, and so is the collector, which is the same metal. The light is ultraviolet of 200 nm. Find the metal's work function.",
  "pe.puzzle.metal.label": "Work function, φ",
  "pe.puzzle.metal.hint.stop":
    "Turn the volts down below zero until the meter only just reads 0.0. That is the stopping voltage.",
  "pe.puzzle.metal.hint.left":
    "The fastest electrons had as many electronvolts as it took volts to stop them.",
  "pe.puzzle.metal.hint.all":
    "φ = the photon's energy, shown under the wavelength, less the stopping voltage without its minus sign.",
  "pe.puzzle.metal.why":
    "It is {w} eV. Every metal has its own, so stopping its electrons tells you which it is.",

  "pe.why":
    "Light of frequency f comes in photons of energy hf, where h is Planck's constant. An electron in the metal takes in one photon whole. It needs the metal's work function φ to get out, so it leaves with hf − φ at the most, and less if it came from deeper in. If hf is less than φ, none come out at all, however bright the light. Brighter light has more photons, so there are more electrons, but none with more energy. A voltage that pushes back stops the fastest at eVₛ = hf − φ. Einstein worked this out in 1905 and was given the Nobel Prize for it. Solar cells, cameras and light meters all count photons by freeing electrons.",
} as const;

addMessages(words);
