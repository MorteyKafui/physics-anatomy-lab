// Light from hydrogen: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.light-from-hydrogen.apparatus.title": "Pink light, taken apart",
  "sim.tour.light-from-hydrogen.apparatus.text":
    "A tube of hydrogen glows pink. Its light goes through a grating, which sends each colour a different way. Drag the telescope round the table to look for them. Beside the bench is what you see in it, over the levels that the light comes from.",
  "sim.tour.light-from-hydrogen.change.title": "The telescope, and the jump",
  "sim.tour.light-from-hydrogen.change.text":
    "Turn the telescope, and choose a jump that an electron might make, from a higher level to a lower one. The formulas tell you what light it gives and where to look for it.",
  "sim.tour.light-from-hydrogen.see.title": "More to see",
  "sim.tour.light-from-hydrogen.see.text":
    "Show or hide the levels under the stage. Here you can put a letter on each part.",
  "sim.tour.light-from-hydrogen.time.title": "One jump, over and over",
  "sim.tour.light-from-hydrogen.time.text":
    "An atom waits only about a hundred-millionth of a second before it jumps. Here one jump is drawn over and over, slow enough to follow. Pause it when you like.",
  "sim.tour.light-from-hydrogen.graph.title": "The spectrum, and its pattern",
  "sim.tour.light-from-hydrogen.graph.text":
    "The first graph shows how bright it is at every angle. The others show the pattern in the wavelengths, which gave the levels away.",

  "lh.name": "Light from hydrogen",
  "lh.on": "lines, levels and jumps",
  "lh.question": "How do we know what the stars are made of?",
  "lh.lead":
    "Take the light of glowing hydrogen apart and you do not get a rainbow. You get a few sharp lines and darkness between. Every kind of atom has lines of its own, like a fingerprint, and starlight has them too.",
  "lh.watch": "nm, from this jump",
  "lh.unit.degrees": "degrees",
  "lh.unit.level": "level",
  "lh.unit.permm": "lines in a millimetre",
  "lh.unit.electrons": "electron masses",
  "lh.time": "The jump is drawn about a hundred million times slower than it is.",

  "lh.angle": "Telescope, θ",
  "lh.from": "The electron jumps from level n₁ =",
  "lh.to": "down to level n₂ =",
  "lh.to.note": "It loses {e}. {kind}",
  "lh.grating": "Grating",
  "lh.grating.option": "{n} lines in 1 mm",
  "lh.gas": "Gas in the tube",
  "lh.gas.light": "Hydrogen",
  "lh.gas.heavy": "Heavy hydrogen",
  "lh.gas.light.note": "The nucleus is one proton",
  "lh.gas.heavy.note": "The nucleus is a proton and a neutron, twice as heavy",
  "lh.next": "On to the next line",
  "lh.straight": "Point it straight on",
  "lh.straight.said": "The telescope points straight at the lamp.",
  "lh.hint": "Drag the telescope round the table",

  "lh.colour.violet": "violet",
  "lh.colour.blue": "blue",
  "lh.colour.green": "blue-green",
  "lh.colour.red": "red",
  "lh.wire.none": "Nothing is on the cross-wire",
  "lh.wire.on": "A {colour} line is on the cross-wire",
  "lh.wire.again": "The {colour} line again, order {k}",
  "lh.kind.ultraviolet": "The light is ultraviolet, which the eye cannot see",
  "lh.kind.seen": "The eye can see the light",
  "lh.kind.infrared": "The light is infrared, which the eye cannot see",

  "lh.tool.levels": "Levels",
  "lh.tool.levels.does": "The energies an electron in hydrogen can have",
  "lh.layer.labels": "Letters on the parts",
  "lh.part.lamp": "Tube of glowing hydrogen",
  "lh.part.collimator": "Collimator: a slit and a lens that make the light go straight along",
  "lh.part.grating": "Grating",
  "lh.part.table": "Table with a scale of degrees",
  "lh.part.telescope": "Telescope, which swings round the table",
  "lh.part.reader": "Reader, which shows the telescope's angle",
  "lh.figure.label":
    "A tube of glowing hydrogen, a collimator, a grating on a round table with a scale of degrees, and a telescope at {a}. {wire}",
  "lh.in.title": "What you see, and why",
  "lh.in.reads": "d sin θ = {nm}",
  "lh.in.levels": "The levels of the electron. Level 1 is much further down",
  "lh.in.free": "free of the nucleus",
  "lh.in.label":
    "The view in the telescope, with its cross-wire. {wire}. Under it are the levels of the electron in hydrogen, closer together the higher they are, with a jump from level {a} to level {b}, which gives light of {nm}.",

  "lh.formula.energy":
    "What the electron loses from level {a} to level {b}. 13.6 eV is what it takes to free it from level 1",
  "lh.formula.wave": "One photon takes it all. hc is 1239.84 eV nm",
  "lh.formula.grating":
    "Where to look: d is from one line of the grating to the next, with {n} in a millimetre",
  "lh.row.angle": "Look for it at",
  "lh.row.angle.none": "nowhere: the wave is too long for this grating",
  "lh.row.unseen": "not to be seen",
  "lh.row.wire": "On the cross-wire",
  "lh.row.wire.value": "{nm}, from level {n} to 2",
  "lh.row.wire.none": "nothing",
  "lh.row.shift": "Heavy hydrogen gives it shorter by",
  "lh.is.ultraviolet": "From {a} to {b}: ultraviolet",
  "lh.is.seen": "From {a} to {b}: light you can see",
  "lh.is.infrared": "From {a} to {b}: infrared",
  "lh.why.one":
    "Level 1 is far below the others, so every jump down to it gives a photon of high energy: ultraviolet.",
  "lh.why.two":
    "The jumps down to level 2 are the ones the eye can see. From 3 it is red, from 4 blue-green, and from higher up violet.",
  "lh.why.more":
    "The higher levels are close together, so a jump between them gives little energy: infrared.",

  "lh.read.angle": "Telescope, θ",
  "lh.read.measured": "Wavelength of a first line here, d sin θ",
  "lh.read.energy": "Energy of the jump, E",
  "lh.read.wavelength": "Wavelength of the jump, λ",
  "lh.read.level": "Energy of level {n}",
  "lh.read.is": "In the telescope",

  "lh.graph.spectrum": "Spectrum",
  "lh.graph.spectrum.title": "What the grating does with the light",
  "lh.graph.spectrum.x": "Telescope, θ (°)",
  "lh.graph.spectrum.y": "Brightness (%)",
  "lh.graph.spectrum.caption":
    "A few sharp lines and nothing between. Further round they come again",
  "lh.graph.spectrum.label": "At {a}: {wire}.",
  "lh.graph.series": "Lines",
  "lh.graph.series.title": "Wavelength from each higher level",
  "lh.graph.series.x": "Jump from level, n₁",
  "lh.graph.series.y": "Wavelength, λ (nm)",
  "lh.graph.series.caption": "The lines crowd together toward a shortest wavelength",
  "lh.graph.series.label": "The jump from level {a} to level {b} gives {nm}.",
  "lh.graph.straight": "Straight line",
  "lh.graph.straight.title": "The pattern, made straight",
  "lh.graph.straight.x": "1 ÷ n₁²",
  "lh.graph.straight.y": "1 ÷ λ (10⁶ /m)",
  "lh.graph.straight.caption":
    "It falls by the Rydberg constant, 10.97 × 10⁶ /m, whatever the lower level",

  "lh.walk.lead":
    "The formula with 13.6 eV is often worked out as if the nucleus stood still. Really the electron and the nucleus go round the point between them. The lighter the nucleus, the more it moves, and every line comes out a little longer.",
  "lh.walk.label": "Mass of the nucleus, in electrons",
  "lh.walk.formula": "Red line, with a nucleus that never moves",
  "lh.walk.full": "Red line, really",
  "lh.walk.step": "0.1 nm, which a good spectroscope can tell",
  "lh.walk.steps": "tenths of a nanometre",
  "lh.walk.moves": "The nucleus moves too",
  "lh.walk.moves.words": "It makes every line {p}% longer.",
  "lh.walk.try": "Make the nucleus lighter until a good spectroscope can tell that it moves.",
  "lh.walk.try.why":
    "Below {edge} electron masses it shows. The nucleus of hydrogen is 1836 and that of heavy hydrogen 3670, so their red lines are 0.18 nm apart. In 1931 Harold Urey saw a faint line just there, and had found heavy hydrogen.",

  "lh.try.red": "Turn the telescope until the red line is on the cross-wire.",
  "lh.try.red.why":
    "It is at {a}, and its wavelength is {nm}. There is nothing on either side of it. That red gives glowing hydrogen its pink, in the lamp and in clouds between the stars.",
  "lh.try.jump":
    "Find the blue-green line, and leave it on the cross-wire. Then choose the jump that makes it.",
  "lh.try.jump.why":
    "From level 4 down to level 2. The electron loses {e}, and a photon of that energy has {nm}: the line you are looking at.",
  "lh.try.unseen": "Find a jump whose light nobody can see in the telescope, however far it turns.",
  "lh.try.unseen.why":
    "Down to level 1. The light is {nm}, far in the ultraviolet. It is there, but the eye is blind to it, and glass stops it. It was found with a camera in a vacuum.",
  "lh.try.heavy": "Change nothing but the gas, to heavy hydrogen. Do the lines move?",
  "lh.try.heavy.why":
    "Hardly: the red line goes from {from} to {to}, which is {a}° here, too little to see on this scale. The electron and the charge are the same. Only the nucleus is heavier, so it moves less.",

  "lh.puzzle.deeper": "A jump further down",
  "lh.puzzle.deeper.ask":
    "The jump from level 3 to level 2 gives red light, 656 nm. The next one is from level 2 to level 1. What will its wavelength be?",
  "lh.puzzle.deeper.longer": "Longer",
  "lh.puzzle.deeper.same": "The same, for it is one level too",
  "lh.puzzle.deeper.shorter": "Shorter",
  "lh.puzzle.deeper.why":
    "The levels are not evenly spaced. From 2 to 1 is more than five times as far down, so the photon has more energy and a shorter wave: 122 nm.",
  "lh.puzzle.coarser": "A coarser grating",
  "lh.puzzle.coarser.ask":
    "The red line is on the cross-wire. The grating is about to be changed from 600 lines in a millimetre to 300. Where will the red line go?",
  "lh.puzzle.coarser.wider": "Further round",
  "lh.puzzle.coarser.same": "Nowhere: it is the same light",
  "lh.puzzle.coarser.closer": "Closer to straight on",
  "lh.puzzle.coarser.why":
    "sin θ = λ ÷ d. With half as many lines they are twice as far apart, so the angle is about half. What you now see at 23.2° is the same red line of the second order.",
  "lh.puzzle.grating": "Measure a grating",
  "lh.puzzle.grating.ask":
    "Nobody knows how many lines this grating has. Hydrogen's wavelengths are known, so use them to find out.",
  "lh.puzzle.grating.label": "Lines in a millimetre",
  "lh.puzzle.grating.hint.find":
    "Turn the telescope from 0° to the first red line you come to, and read its angle.",
  "lh.puzzle.grating.hint.space":
    "It is 656.47 nm, and d = λ ÷ sin θ is the space between two lines of the grating.",
  "lh.puzzle.grating.hint.all": "The number in a millimetre is 1 000 000 × sin θ ÷ 656.47.",
  "lh.puzzle.grating.why":
    "It has {n} lines in each millimetre. Light whose wavelength is known is a ruler finer than any that could be cut.",

  "lh.why":
    "An electron in an atom cannot have just any energy. In hydrogen it can only be on levels of −13.6 eV ÷ n², with n = 1, 2, 3 and so on. In the glowing tube atoms are knocked up to higher levels, and when an electron drops from one to a lower one, a photon carries off the difference: hf = E₁ − E₂. So hydrogen gives only certain wavelengths: 1/λ = R (1/n₂² − 1/n₁²), where R is 10.97 million to the metre. Balmer found the pattern in 1885, and Bohr explained it in 1913 with his levels. Every element has its own. In 1868 a yellow line in the light of the Sun fitted nothing known on Earth, and that is how helium was found, 27 years before anyone had any of it in a bottle.",
} as const;

addMessages(words);
