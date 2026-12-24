// The laser and slits: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.laser-and-slits.apparatus.title": "The laser, the slits and the screen",
  "sim.tour.laser-and-slits.apparatus.text":
    "The laser shines through slits in a black slide, onto a white screen. Drag the screen along the bench, or use the arrow keys. Beside it is the same screen seen straight on and magnified, with the lights off: drag the light meter across it.",
  "sim.tour.laser-and-slits.change.title": "Meter, slits, laser and screen",
  "sim.tour.laser-and-slits.change.text":
    "Move the light meter, open one slit or several, change the laser's colour, the gap between the slits, how wide they are, or how far away the screen is. Or put in a grating, with hundreds of lines in each millimetre.",
  "sim.tour.laser-and-slits.see.title": "See the beam",
  "sim.tour.laser-and-slits.see.text":
    "Show the beam in the air, as dust would, and a letter on each part. Under the stage, Waves meeting shows the light from two slits arriving at the meter, and Two paths shows how much further one of them came.",
  "sim.tour.laser-and-slits.time.title": "Pause the waves",
  "sim.tour.laser-and-slits.time.text":
    "Light waves far too fast to follow, so here they are always slowed. Turn on Waves meeting, then pause to compare them.",
  "sim.tour.laser-and-slits.graph.title": "Brightness across the screen",
  "sim.tour.laser-and-slits.graph.text":
    "The line is how bright the screen is from one side to the other; the red point is the light meter. The other graph shows how the stripes spread as the screen moves away.",

  "ls.name": "Laser and slits",
  "ls.on": "on an optical bench",
  "ls.question": "How can light and light make dark?",
  "ls.lead":
    "Light is a wave. Where the light from two slits arrives in step it adds up to a bright stripe; where it arrives out of step it cancels.",
  "ls.watch": "% as bright as the middle",
  "ls.part.laser": "Laser. Never look into its beam",
  "ls.part.slits": "Slide with slits, far finer than drawn",
  "ls.part.screen": "White screen with a millimetre scale",
  "ls.part.meter": "Light meter and its probe",
  "ls.part.rule": "Optical bench with a metre scale",
  "ls.probe": "Light meter, y from the middle",
  "ls.count": "Slits open, N",
  "ls.count.1": "One",
  "ls.count.2": "Two",
  "ls.count.3": "Three",
  "ls.count.5": "Five",
  "ls.wavelength": "Laser's wavelength, λ",
  "ls.lasers": "Lasers you can buy",
  "ls.colour.violet": "Violet light",
  "ls.colour.blue": "Blue light",
  "ls.colour.green": "Green light",
  "ls.colour.yellow": "Yellow light",
  "ls.colour.orange": "Orange light",
  "ls.colour.red": "Red light",
  "ls.spacing": "Slit to slit, d",
  "ls.distance": "Slits to screen, D",
  "ls.listen": "Listen to the light",
  "ls.switch": "Laser on or off",
  "ls.unit.mm": "mm",
  "ls.unit.mmName": "millimetres",
  "ls.unit.nm": "nm",
  "ls.unit.nmName": "nanometres",
  "ls.unit.cm": "cm",
  "ls.unit.cmName": "centimetres",
  "ls.tool.waves": "Waves meeting",
  "ls.tool.waves.does":
    "Shows the light from two slits arriving at the meter, and what it adds up to.",
  "ls.layer.beam": "The beam in the air",
  "ls.layer.labels": "Labels on the parts",
  "ls.in.title": "The screen, straight on and magnified",
  "ls.in.titleShort": "Screen, magnified",
  "ls.in.mm": "mm from the middle",
  "ls.in.mmShort": "mm",
  "ls.in.probe": "Light meter's place on the screen",
  "ls.in.probeValue": "{y} millimetres from the middle, {level}% as bright as the middle",
  "ls.in.one": "One slit",
  "ls.in.next": "The next slit",
  "ls.in.sum": "All together",
  "ls.in.path": "One path is {waves} wavelengths longer than the next",
  "ls.in.pathShort": "{waves} wavelengths longer",
  "ls.in.alone": "One slit: no other light to meet",
  "ls.read.fringe": "Stripe to stripe, λD/d",
  "ls.read.path": "Extra path at the meter, d sin θ",
  "ls.read.waves": "Extra path, in wavelengths",
  "ls.read.envelope": "One slit's first dark place, λD/a",
  "ls.read.level": "Brightness at the meter",
  "ls.read.step": "At the meter",
  "ls.read.none": "none: one slit",
  "ls.read.in": "The waves arrive in step",
  "ls.read.out": "The waves arrive half a wave out, and cancel",
  "ls.read.between": "The waves are partly out of step",
  "ls.read.single": "Light from one slit only",
  "ls.read.off": "The laser is off",
  "ls.time.slowed": "Drawn 10¹⁵ times slower than light really waves.",
  "ls.graph.name": "Brightness",
  "ls.graph.title": "Brightness across the screen",
  "ls.graph.x": "Place on the screen, y (mm)",
  "ls.graph.y": "Brightness",
  "ls.graph.caption": "The line is this set-up; points off it were made with another",
  "ls.graph.label": "Brightness across the screen. At {x} mm it is {y}% of the middle's",
  "ls.apart.name": "Stripe to stripe",
  "ls.apart.title": "How far apart the stripes are",
  "ls.apart.x": "Slits to screen, D (cm)",
  "ls.apart.y": "Stripe to stripe (mm)",
  "ls.apart.caption": "A straight line through zero: twice as far, twice as wide",
  "ls.apart.none": "One slit makes no stripes",
  "ls.apart.label": "Stripe spacing against distance. At {x} cm the stripes are {y} mm apart",
  "ls.try.dark": "Move the light meter to the first dark stripe beside the middle.",
  "ls.try.dark.why":
    "Light from one slit travelled {waves} wavelengths further than light from the other. Its crests meet the other's troughs, so they cancel.",
  "ls.try.bright": "Now find a bright stripe that is not the middle one.",
  "ls.try.bright.why":
    "Here one path is 1 whole wavelength longer than the other, so the waves are back in step and add up.",
  "ls.try.bright.whyMany":
    "Here one path is {n} whole wavelengths longer than the other, so the waves are back in step and add up.",
  "ls.try.wider": "Spread the stripes out by at least a third. There are three ways to do it.",
  "ls.try.wider.why":
    "From {from} mm to {to} mm. Longer waves, closer slits or a farther screen all widen the stripes: the spacing is λD/d.",
  "ls.try.one": "Leave only one slit open. What happens to the stripes?",
  "ls.try.one.why":
    "They are gone: there is no second light to meet. What is left is one slit's own light, spread out until its first dark place {mm} mm from the middle.",
  "ls.try.five": "Open five slits, and look at the bright stripes.",
  "ls.try.five.why":
    "They stay where they were but turn thin and sharp. With five waves, a small step out of line is enough to cancel most of the light. That is how a grating sorts colours.",
  "ls.walk.lead":
    "λD/d takes the angle to the stripe to be small. A grating has hundreds of slits in each millimetre, and throws its light much wider.",
  "ls.walk.label": "How fine the slits are, slits in each millimetre",
  "ls.walk.unit": "per mm",
  "ls.walk.unitName": "slits per millimetre",
  "ls.walk.formula": "First bright stripe, λD/d",
  "ls.walk.full": "Where it really falls",
  "ls.walk.step": "one 1 mm mark on the screen's scale",
  "ls.walk.steps": "marks on the scale",
  "ls.walk.angle": "The light leaves at a wide angle",
  "ls.walk.angle.words":
    "The bright stripe is where d sin θ is one wavelength, and a flat screen is further away at the side. That moves it {mm} mm outwards.",
  "ls.walk.air": "The light is in air, not empty space",
  "ls.walk.air.words": "Air shortens the wavelength by 3 parts in 10,000. That moves it {mm} mm.",
  "ls.walk.try":
    "Open Where the model breaks, and make the slits finer until λD/d is wrong by a mark you can see.",
  "ls.walk.try.why": "The edge is {edge}. Past it, use d sin θ = nλ, as grating questions do.",
  "ls.why":
    "Each slit sends light out in all directions. At a place y on the screen, light from one slit has travelled d sin θ further than light from the next. Where that is a whole number of wavelengths the waves arrive in step and make a bright stripe; halfway between, two slits cancel. The bright stripes are λD/d apart. Each slit has a width of its own, a, so its light fades to dark at λD/a and the stripes fade with it.",
  "ls.figure.label":
    "The laser and slits. Left and right arrows move the screen along the bench. Space switches the laser.",
  "ls.figure.value": "Screen {cm} centimetres from the slits",
  "ls.figure.hint": "Drag the screen along the bench",
  "ls.readout": "y = {y} mm, {level}% as bright as the middle",
  "ls.readout.off": "The laser is off",
  "ls.said.on": "The laser is on.",
  "ls.said.off": "The laser is off, and the screen is dark.",
  "ls.said.listen":
    "The meter hums as loudly as the light is bright: {level}% here. Move it and listen for the dark stripes.",
  "ls.slide": "Slide in the holder",
  "ls.slide.slits": "Slits",
  "ls.slide.grating": "Grating",
  "ls.width": "Width of each slit, a",
  "ls.lines": "Lines in each millimetre, N",
  "ls.gratings": "Gratings schools have",
  "ls.unit.lines": "per mm",
  "ls.unit.linesName": "lines per millimetre",
  "ls.tool.paths": "Two paths",
  "ls.tool.paths.does":
    "Shows the light's way from two slits to the meter, with the extra piece marked.",
  "ls.in.extra": "Extra path: {waves} wavelengths, or {nm} nm",
  "ls.in.extraShort": "Extra: {waves} λ, {nm} nm",
  "ls.in.angle": "Not to scale: waves drawn far bigger",
  "ls.case": "Go to a stripe",
  "ls.case.middle": "The middle",
  "ls.case.dark1": "1st dark",
  "ls.case.bright1": "1st bright",
  "ls.case.dark2": "2nd dark",
  "ls.case.bright2": "2nd bright",
  "ls.case.spot1": "1st spot",
  "ls.case.spot2": "2nd spot",
  "ls.case.spot3": "3rd spot",
  "ls.case.off": "The 2nd bright stripe is off this screen.",
  "ls.case.missing": "Bright stripe {n} is missing: each slit sends almost no light that way.",
  "ls.formula.spacing":
    "How far apart the bright stripes are: the wavelength, times the distance to the screen, shared by the gap between the slits. All in millimetres.",
  "ls.formula.path":
    "How much further light from one slit travels to reach the meter. sin θ is y ÷ √(y² + D²), and a millimetre is 10⁶ nm.",
  "ls.formula.waves":
    "The extra path counted in wavelengths. A whole number is bright; a whole number and a half is dark.",
  "ls.formula.wavesMany":
    "The extra path from one slit to the next, counted in wavelengths. A whole number is bright.",
  "ls.formula.one":
    "Where one slit's own light first fades to dark, y from the middle. A narrower slit spreads its light wider.",
  "ls.formula.lines": "From one line to the next: a millimetre shared among all its lines.",
  "ls.formula.angle":
    "Light from neighbouring lines is in step only where the extra path, d sin θ, is a whole number of wavelengths.",
  "ls.formula.spot":
    "Where that angle meets the screen. These angles are too wide for λD ÷ d. Here tan θ is sin θ ÷ √(1 − sin² θ).",
  "ls.row.step": "Extra path at the meter",
  "ls.row.in": "in step",
  "ls.row.out": "half a wave out",
  "ls.row.partly": "partly out of step",
  "ls.row.alone": "One slit alone would give",
  "ls.row.level": "Brightness at the meter",
  "ls.row.order": "Spot worked out here, n",
  "ls.row.theta": "Its angle from the middle, θ",
  "ls.row.orders": "Spots there can be on each side",
  "ls.happens.off": "The laser is off",
  "ls.happens.off.why": "There is no light to meet. The sums say where the stripes would be.",
  "ls.happens.middle": "The bright middle, n = 0",
  "ls.happens.middle.why":
    "Both paths are the same length, so every wave arrives in step, whatever its colour.",
  "ls.happens.bright": "Bright stripe, n = {n}",
  "ls.happens.bright.why":
    "One path is longer by whole wavelengths. Crest meets crest again, and the light adds up.",
  "ls.happens.dark": "A dark stripe",
  "ls.happens.dark.why":
    "One path is longer by an odd half wavelength. Crest meets trough, and the two lights cancel. The energy is not lost: it goes to the bright stripes.",
  "ls.happens.darkMany": "A dark place",
  "ls.happens.darkMany.why":
    "With more than two slits there are more ways to cancel: here the waves from all of them add up to almost nothing.",
  "ls.happens.faded": "Almost no light comes this way",
  "ls.happens.faded.why":
    "One slit's own light is close to its dark place here, so there is hardly anything to add up, in step or not.",
  "ls.happens.between": "Between bright and dark",
  "ls.happens.between.why": "The waves arrive partly out of step, so they partly cancel.",
  "ls.happens.single": "One slit: no stripes",
  "ls.happens.single.why":
    "There is no second light to meet. One slit's light just spreads, and a narrower slit spreads it more.",
  "ls.happens.spot": "In spot number {n}",
  "ls.happens.spot.why":
    "Light from hundreds of lines arrives in step here. A little to either side their waves are all at different points and cancel, so the light is a sharp spot.",
  "ls.happens.gap": "Between the spots",
  "ls.happens.gap.why":
    "Light arrives from hundreds of lines, each a little more out of step than the last. Together they cancel completely.",
  "ls.happens.noSpot": "Spot {n} is missing",
  "ls.happens.noSpot.why":
    "The waves would be in step here. But each gap is a third of the spacing, and one gap sends no light at just this angle.",
  "ls.puzzle.colour": "Find the colour of a hidden laser",
  "ls.puzzle.colour.ask":
    "The light is drawn grey so its colour does not give it away. Measure the stripes, and work out the laser's wavelength.",
  "ls.puzzle.colour.hint.stripe":
    "Move the meter to a bright stripe, and read how far it is from the middle. You know d and D from the controls.",
  "ls.puzzle.colour.hint.many":
    "Measure to a stripe far from the middle and divide by its number: a small mistake is then shared out.",
  "ls.puzzle.colour.hint.all":
    "λ = Δy × d ÷ D, with all three in millimetres. Then multiply by 1,000,000 to have nanometres.",
  "ls.puzzle.colour.why":
    "The stripes are {mm} mm apart, so λ = {mm} × {d} ÷ {D} mm, which is {nm} nm. A ruler and two slits can measure something 2,000 times smaller than a millimetre.",
  "ls.puzzle.narrower": "What do narrower slits do?",
  "ls.puzzle.narrower.ask":
    "Two slits stay 0.2 mm apart, but each is made three times narrower. What happens to the bright stripes?",
  "ls.puzzle.narrower.apart": "They move further apart",
  "ls.puzzle.narrower.stay": "They stay put, and more of them show",
  "ls.puzzle.narrower.closer": "They move closer together",
  "ls.puzzle.narrower.why":
    "The spacing λD/d depends on the gap between the slits, not on their width. A narrower slit spreads its own light wider, so stripes further out light up too.",
  "ls.gr.on": "with a grating",
  "ls.gr.question": "How can fine lines sort colours?",
  "ls.gr.lead":
    "A grating is hundreds of slits side by side. Their light adds up only at a few sharp angles, and each colour has its own.",
  "ls.gr.part.slits": "Grating, its lines far finer than drawn",
  "ls.gr.part.screen": "Wide white screen, marked in centimetres",
  "ls.gr.case": "Go to a spot",
  "ls.gr.case.off": "Spot {n} misses the screen: bring the screen nearer, or use fewer lines.",
  "ls.gr.case.missing": "The 3rd spot is dark: one gap alone sends no light that way.",
  "ls.gr.in.title": "The wide screen, straight on",
  "ls.gr.in.titleShort": "Wide screen",
  "ls.gr.in.one": "One line",
  "ls.gr.in.next": "The next line",
  "ls.gr.in.sum": "All lines",
  "ls.gr.read.first": "First spot from the middle, y₁",
  "ls.gr.apart.name": "First spot",
  "ls.gr.apart.title": "How far out the first spot is",
  "ls.gr.apart.y": "First spot (mm)",
  "ls.gr.apart.caption": "A straight line through zero: the angle stays the same",
  "ls.gr.apart.label": "First spot against distance. At {x} cm it is {y} mm from the middle",
  "ls.gr.graph.caption": "Sharp spots, with nothing between them",
  "ls.gr.try.first": "Move the light meter to the first bright spot beside the middle.",
  "ls.gr.try.first.why":
    "Spot {n}, {mm} mm out. Light from each of the {lines} lines in a millimetre arrives a whole number of wavelengths behind the last, here {n}, so it is all in step.",
  "ls.gr.try.finer": "Put in a finer grating. Where does the first spot go?",
  "ls.gr.try.finer.why":
    "Out from {from} cm to {to} cm. With the lines closer together, the light must leave at a wider angle for its paths to differ by a whole wavelength.",
  "ls.gr.try.colours":
    "Keep that grating, and use a laser whose waves are at least 100 nm shorter.",
  "ls.gr.try.colours.why":
    "The first spot moved in from {from} cm to {to} cm. Each colour has its own place, so a grating spreads white light into a rainbow. Astronomers read what stars are made of this way.",
  "ls.gr.why":
    "A grating has hundreds of slits in every millimetre, d apart. Light from neighbours differs in path by d sin θ, and only where that is a whole number of wavelengths does all of it arrive in step: d sin θ = nλ. Anywhere else the hundreds of waves cancel, so there are sharp spots with darkness between. The lines are so close that the angles are wide, and a longer wave needs a wider one. That sorts light by its colour.",
  "ls.gr.figure.label":
    "The laser and a grating. Left and right arrows move the wide screen along the bench. Space switches the laser.",
} as const;

addMessages(words);
