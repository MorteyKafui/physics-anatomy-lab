// Ripple tank: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.ripple-tank.apparatus.title": "The ripple tank",
  "sim.tour.ripple-tank.apparatus.text":
    "A motor shakes a bar, or one or two dippers, in a tray of shallow water. Light from above makes each crest a bright line and each trough a dark one. Drag the cork to see how much the water moves anywhere.",
  "sim.tour.ripple-tank.change.title": "Choose what to look at",
  "sim.tour.ripple-tank.change.text":
    "Waves can meet each other, bounce off a wall, bend into shallow water, or spread through a gap. Pick one. What happens, and its formulas with your numbers, are right under it.",
  "sim.tour.ripple-tank.see.title": "Measure the waves",
  "sim.tour.ripple-tank.see.text":
    "Under the stage are two tools. One measures from crest to crest. The other draws the lines where the water stays still, and the angles.",
  "sim.tour.ripple-tank.time.title": "Always slowed down",
  "sim.tour.ripple-tank.time.text":
    "Real ripples go by many times a second, too fast to follow. A laboratory uses a flashing lamp to slow them. Here they are always drawn at least 10 times slower.",
  "sim.tour.ripple-tank.graph.title": "How much the water moves",
  "sim.tour.ripple-tank.graph.text":
    "The graph shows how much the water rises and falls all along a line through the cork. The dot is the cork.",

  "rk.name": "Ripple tank",
  "rk.on": "with a bar, dippers, walls and gaps",
  "rk.look": "What do the waves do?",
  "rk.look.meet": "Meet: interference",
  "rk.look.bounce": "Bounce: reflection",
  "rk.look.bend": "Bend: refraction",
  "rk.look.spread": "Spread: diffraction",

  "rk.meet.question": "What happens where waves meet?",
  "rk.meet.lead":
    "Two dippers shake the water together, and their rings run through each other. In some places the water jumps twice as high. In others it hardly moves at all.",
  "rk.bounce.question": "Which way do waves bounce?",
  "rk.bounce.lead":
    "Waves that meet a wall come back. Turn the wall and they leave a new way. Bend the wall and it can gather them all at one place.",
  "rk.bend.question": "Do waves slow down in shallow water?",
  "rk.bend.lead":
    "A sheet of glass on the floor of the tank makes the water over it shallow. Watch the crests as they cross its edge: how far apart they are, and which way they go.",
  "rk.spread.question": "Can waves go round a corner?",
  "rk.spread.lead":
    "A barrier stops the waves, all but what falls on its gap. What comes out does not go only straight on. How wide it spreads depends on the gap.",

  "rk.watch.two": "% as high at the cork as one dipper alone makes it",
  "rk.watch.meet": "% as high at the cork as with nothing in the way",
  "rk.watch.bend": "cm from crest to crest over the glass; {cm} cm before it",

  "rk.source": "What makes the waves",
  "rk.source.two": "Two dippers",
  "rk.source.one": "One dipper",
  "rk.source.bar": "The bar",
  "rk.source.note.two": "Each dipper sends out rings, both in step",
  "rk.source.note.one": "One dipper sends out rings",
  "rk.source.note.bar": "The bar sends out straight waves",
  "rk.frequency": "Motor's speed: the waves' frequency, f",
  "rk.depth": "Depth of the water, d",
  "rk.apart": "From dipper to dipper",
  "rk.apart.none": "Only two dippers are some way apart, so this is not used",
  "rk.wall": "The wall",
  "rk.wall.flat": "Straight",
  "rk.wall.hollow": "Hollow",
  "rk.wall.bulging": "Bulging",
  "rk.turn": "Wall turned from facing the waves",
  "rk.radius": "Radius of the wall's curve, R",
  "rk.radius.none": "A straight wall has no curve, so this is not used",
  "rk.over": "Depth of the water over the glass",
  "rk.over.none": "As deep as the rest of the tank: the glass changes nothing",
  "rk.slant": "Edge of the glass turned from facing the waves",
  "rk.gaps": "Gaps in the barrier",
  "rk.gaps.1": "One",
  "rk.gaps.2": "Two",
  "rk.width": "Width of each gap, a",
  "rk.width.note": "{n} wavelengths wide",
  "rk.between": "From the middle of one gap to the other",
  "rk.between.none": "There is only one gap, so this is not used",
  "rk.between.wide": "Held at {cm} cm, so that the gaps stay apart",
  "rk.along": "Cork: place along the rule",
  "rk.side": "Cork: distance from the middle, away from you",

  "rk.unit.hz": "Hz",
  "rk.unit.hzName": "hertz, waves each second",
  "rk.unit.mm": "mm",
  "rk.unit.mmName": "millimetres",
  "rk.unit.cm": "cm",
  "rk.unit.cmName": "centimetres",
  "rk.unit.deg": "°",
  "rk.unit.degName": "degrees",
  "rk.unit.speed": "cm/s",
  "rk.unit.speedName": "centimetres per second",

  "rk.motor": "Motor on or off",
  "rk.said.on": "The motor runs, and waves cross the tank.",
  "rk.said.off": "The motor stops, and the water comes to rest.",
  "rk.rate.tenth": "10× slower",
  "rk.rate.thirtieth": "30× slower",
  "rk.rate.hundredth": "100× slower",

  "rk.tool.ruler": "Measure the waves",
  "rk.tool.ruler.does":
    "Measures from crest to crest over as many as five waves, moving along with them.",
  "rk.tool.rays": "Lines and angles",
  "rk.tool.rays.does":
    "Draws the way the waves go, their angles, and dashed lines where the water stays still.",
  "rk.layer.labels": "Labels on the parts",
  "rk.line.waves": "{n} waves",
  "rk.line.measured": "{n} waves: {cm} cm",
  "rk.line.measured1": "1 wave: {cm} cm",

  "rk.part.motor": "Motor, with a weight off its middle that shakes the bridge",
  "rk.part.maker.meet": "Bar or dippers, which make the waves",
  "rk.part.maker": "Bar or dipper, which makes the waves",
  "rk.part.tank": "Tray of water, with foam round it to soak the waves up",
  "rk.part.cork": "Cork, which bobs as the water does",
  "rk.part.lamp": "Lamp: crests gather its light and troughs spread it",
  "rk.part.box": "Speed box, which sets how often the motor turns",
  "rk.part.wall": "Wall, just out of the water",
  "rk.part.glass": "Sheet of glass, which makes the water shallow",
  "rk.part.barrier": "Barrier, with one gap or two",

  "rk.figure.label":
    "The ripple tank, live. Drag the cork over the water, or move it with the arrow keys.",
  "rk.figure.cork": "The cork",
  "rk.figure.cork.value": "{along} cm along the rule, {side} cm from the middle",
  "rk.figure.apart": "The dippers' distance apart",
  "rk.figure.turn": "The wall's turn",
  "rk.figure.slant": "The turn of the glass's edge",
  "rk.figure.width": "The gap's width",
  "rk.figure.cm": "{v} centimetres",
  "rk.figure.deg": "{v} degrees",
  "rk.hint": "Drag the cork, or a yellow grip",
  "rk.hint.cork": "Drag the cork over the water",

  "rk.row.often": "Waves each second, f",
  "rk.row.goes": "Speed of the waves, v",
  "rk.row.length": "From crest to crest, λ",
  "rk.row.way": "Angle from the line square to the edge",
  "rk.row.quiet": "Quiet lines in the pattern",
  "rk.row.level": "Height at the cork, with nothing in the way as 100%",
  "rk.row.level2": "Height at the cork, with one dipper alone as 100%",
  "rk.same": "the same",
  "rk.slower": "slower",
  "rk.shorter": "shorter",
  "rk.nearer": "smaller",

  "rk.formula.ways":
    "How much further the cork is from one dipper than from the other, divided by the length of a wave, says how many waves one ring is behind the other.",
  "rk.formula.waysGaps":
    "How much further the cork is from one gap than from the other, divided by the length of a wave, says how many waves one is behind the other.",
  "rk.formula.bounce":
    "Waves leave a straight wall at the same angle as they came, both measured from the line that stands square to the wall.",
  "rk.formula.hollow":
    "A hollow wall gathers straight waves half as far in front of it as the radius of its curve.",
  "rk.formula.bulging":
    "A bulging wall spreads straight waves as if they came from half its radius behind it.",
  "rk.formula.bend":
    "The sine of the angle after the edge is the sine of the angle before it, times how many times shorter the waves have become.",
  "rk.formula.gap":
    "The sine of the angle to the first still line is the length of a wave divided by the width of the gap.",
  "rk.formula.length":
    "In one second as many waves pass as the motor makes, so each is as long as the speed divided by the frequency.",
  "rk.formula.speed":
    "Two things pull a crest down and send it on: its weight, g, which counts most for long waves, and the water's skin, σ, for short ones. The last part is how much the floor holds them back.",
  "rk.worked.bend": "sin r = {sum}, so r = {r}°",
  "rk.worked.gap": "sin θ = {sum}, so θ = {angle}°",
  "rk.worked.gapNone": "{sum}, which is over 1: there is no still line, only rings",

  "rk.happens.off": "The motor is off",
  "rk.happens.off.why":
    "The last waves ran into the foam and were soaked up. Start the motor again to make more.",
  "rk.happens.bar": "Straight waves with nothing in their way",
  "rk.happens.bar.why":
    "Every part of the bar pushes the water at the same moment, so the crests are straight lines. They fade a little on the way: the water rubs on the floor and on itself.",
  "rk.happens.one": "Rings from one dipper",
  "rk.happens.one.why":
    "The push spreads out evenly all round, so the crests are rings. Each ring grows, and what it carries is shared round a longer line, so it gets lower.",
  "rk.happens.two.loud": "The two waves arrive in step",
  "rk.happens.two.loud.why":
    "One ring has come a whole number of waves further than the other, or no further. Crest meets crest and trough meets trough, so the cork jumps about twice as far. This is constructive interference.",
  "rk.happens.two.quiet": "The two waves arrive opposite",
  "rk.happens.two.quiet.why":
    "One ring has come about half a wave further, so its crest meets the other's trough. They cancel, and the cork hardly moves. This is destructive interference. It is not quite still if one ring is a little higher.",
  "rk.happens.two.between": "The two waves arrive partly in step",
  "rk.happens.two.between.why":
    "One ring has come further by something between half a wave and a whole one. They add up in part. Move the cork to the side to find where they cancel.",
  "rk.happens.facing": "Straight waves meet a wall that faces them",
  "rk.happens.facing.why":
    "The waves come straight back through the ones still arriving. In some lines the two always cancel, and in lines between them they always add up. The pattern jumps up and down on the spot: a standing wave.",
  "rk.happens.flat": "Waves bounce off a straight wall",
  "rk.happens.flat.why":
    "Each part of the wall sends back a ring as a crest reaches it. The end that is reached first starts first, and all the rings together make a new straight crest, leaning as much the other way. Where they cross the waves still coming, the water is a pattern of squares.",
  "rk.happens.hollow": "A hollow wall gathers the waves",
  "rk.happens.hollow.why":
    "Each part of the wall faces a slightly different way, and sends its piece of the wave toward the same place. The water jumps highest there, at the focus. A dish for television does the same with radio waves.",
  "rk.happens.bulging": "A bulging wall spreads the waves",
  "rk.happens.bulging.why":
    "Each part of the wall sends its piece of the wave further aside. What comes back is a spreading ring, as if a dipper stood behind the wall.",
  "rk.happens.level": "The water over the glass is as deep as the rest",
  "rk.happens.level.why":
    "The waves cannot tell that the glass is there: they go as fast over it as before. Make the water over it shallower.",
  "rk.happens.straight": "Waves run straight into shallow water",
  "rk.happens.straight.why":
    "In shallow water the floor holds the waves back, so they go slower. The motor still makes as many each second, so they crowd together: shorter, but as often. All of a crest slows at the same moment, so it does not turn.",
  "rk.happens.bend": "Waves bend as they enter shallow water",
  "rk.happens.bend.why":
    "One end of each crest reaches the shallow part first and slows down, while the rest still runs. So the crest swings round, like a cart with one wheel in sand. Light does the same as it enters glass.",
  "rk.happens.ring": "A gap narrower than a wave: rings",
  "rk.happens.ring.why":
    "What comes through is a single push on the water, much as a dipper gives, so it goes out all round. A narrower gap lets less through, so the rings are lower. This is diffraction.",
  "rk.happens.beam": "A gap wider than a wave: a beam that spreads",
  "rk.happens.beam.why":
    "Straight ahead every part of the gap sends in step. At the angle of the still line, the waves from one half of the gap cancel those from the other. The wider the gap, the smaller that angle, and the sharper the shadow beside the beam.",
  "rk.happens.gaps": "Two gaps, with the cork before them",
  "rk.happens.gaps.why":
    "Each gap sends out rings on the far side, and they meet as two dippers' rings do. Move the cork past the barrier to see where they cancel.",
  "rk.happens.gaps.loud": "The waves from the two gaps arrive in step",
  "rk.happens.gaps.loud.why":
    "One has come a whole number of waves further than the other, or no further, so they add up. Light through two slits makes a bright stripe here.",
  "rk.happens.gaps.quiet": "The waves from the two gaps arrive opposite",
  "rk.happens.gaps.quiet.why":
    "One has come about half a wave further, so crest meets trough and they cancel. Light through two slits makes a dark stripe here.",
  "rk.happens.gaps.between": "The waves from the two gaps arrive partly in step",
  "rk.happens.gaps.between.why":
    "One has come further by something between half a wave and a whole one, so they add up in part.",

  "rk.read.speed": "Speed of the waves, v",
  "rk.read.length": "From crest to crest, λ",
  "rk.read.school": "Speed by the school formula, √(gd)",
  "rk.read.group": "Speed of a whole group of waves",
  "rk.read.fade": "Height lost in each 10 cm, by rubbing",
  "rk.read.level": "Height at the cork",
  "rk.read.waves": "One way to the cork is longer by",
  "rk.read.wavesValue": "{n} waves",
  "rk.read.quiet": "Quiet lines in the pattern",
  "rk.read.over": "Speed over the glass",
  "rk.read.overLength": "From crest to crest over the glass",
  "rk.read.out": "Angle after the edge, r",
  "rk.read.back": "Height sent back at the edge",
  "rk.read.focus": "The focus is in front of the wall by",
  "rk.read.angle": "Angle to the first still line, θ",
  "rk.read.none": "none",

  "rk.graph.x.side": "Distance from the middle line (cm)",
  "rk.graph.x.along": "Place along the rule (cm)",
  "rk.graph.y.level": "How high (share)",
  "rk.across.name": "Across the tank",
  "rk.across.title": "How high the water goes, across the tank at the cork",
  "rk.across.caption": "Peaks are where waves add up. Dips are the quiet places.",
  "rk.across.label":
    "How high the water goes across the tank. {x} centimetres from the middle, where the cork is, it is {y} percent.",
  "rk.alongs.name": "Along the tank",
  "rk.alongs.title": "How high the water goes, along the tank at the cork",
  "rk.alongs.caption": "Before the wall the waves cross those sent back. Behind it is its shadow.",
  "rk.alongs.label":
    "How high the water goes along the tank. At {x} centimetres on the rule, where the cork is, it is {y} percent.",
  "rk.speeds.name": "Speed and frequency",
  "rk.speeds.title": "Speed of the waves at this depth",
  "rk.speeds.x": "Frequency (Hz)",
  "rk.speeds.y": "Speed (cm/s)",
  "rk.speeds.caption": "It is not one number: waves of another frequency go at another speed.",
  "rk.speeds.label":
    "Speed of the waves against frequency. At {x} hertz they go {y} centimetres a second.",
  "rk.depths.name": "Speed and depth",
  "rk.depths.title": "Speed of the waves at this frequency",
  "rk.depths.x": "Depth (mm)",
  "rk.depths.y": "Speed (cm/s)",
  "rk.depths.caption": "The dot is the water over the glass. In deep water the line goes level.",
  "rk.depths.label":
    "Speed of the waves against depth. Over the glass, {x} millimetres deep, they go {y} centimetres a second.",
  "rk.angles.name": "Angles",
  "rk.angles.title": "Angle before and after the edge",
  "rk.angles.x": "Before, i (degrees)",
  "rk.angles.y": "After, r (degrees)",
  "rk.angles.caption": "Were nothing bent, the line would go up by one for each one along.",
  "rk.angles.label":
    "Angle after the edge against angle before it: {x} degrees becomes {y} degrees.",
  "rk.edges.name": "Gap and spread",
  "rk.edges.title": "How far the waves spread from one gap",
  "rk.edges.x": "Width of the gap (cm)",
  "rk.edges.y": "Angle to the still line (°)",
  "rk.edges.caption": "At 90° there is no still line: the waves go out all round.",
  "rk.edges.label":
    "Angle to the first still line against the gap's width. At {x} centimetres it is {y} degrees.",

  "rk.readout.level": "{f} Hz, {d} mm deep, cork at {level}%",
  "rk.readout.bend": "{f} Hz, {over} mm over the glass, λ = {cm} cm",
  "rk.readout.off": "Motor off",

  "rk.try.quiet":
    "Drag the cork away from the middle until it hardly moves, though both dippers are going.",
  "rk.try.quiet.why":
    "The cork is {n} waves further from one dipper than from the other. A crest from one always comes with a trough from the other, and the water stays almost still.",
  "rk.try.loud":
    "Go on to the side, past the quiet place. Find where the cork jumps twice as high again.",
  "rk.try.loud.why":
    "Now one ring has come a whole wave further. Crest meets crest once more, so the cork moves {level}% as much as with one dipper.",
  "rk.try.lines": "Make at least four more quiet lines than there are now.",
  "rk.try.lines.why":
    "There were {from} and now there are {to}. Shorter waves, or dippers further apart, leave room for more half waves between the two ways.",
  "rk.try.steady": "Find a depth at which waves of 5 Hz and of 10 Hz go at nearly the same speed.",
  "rk.try.steady.why":
    "At {d} mm both go at about {v} cm/s. The floor slows short waves, the water's skin speeds them up, and at about 5 mm the two cancel.",
  "rk.try.right": "Turn the wall until the waves leave it square to the way they came.",
  "rk.try.right.why":
    "At 45° the waves come in 45° on one side of the wall's square line and leave 45° on the other: 90° in all.",
  "rk.try.still":
    "Turn a straight wall to 0°, so it faces the waves. Find a place in front of it where the cork stays still.",
  "rk.try.still.why":
    "The waves that come and the ones sent back always cancel here. The next still place is half a wave away, {cm} cm.",
  "rk.try.focus":
    "Choose the hollow wall, facing the waves. Find where the water jumps more than three times as high.",
  "rk.try.focus.why":
    "The cork is {cm} cm in front of the wall, near its focus at half the radius, {focus} cm. The wall sends every part of the wave here.",
  "rk.try.slow": "Make the waves over the glass a quarter shorter than the others, or more.",
  "rk.try.slow.why":
    "Over the glass they are {two} cm long, against {one} cm. The motor makes as many each second, so shorter waves are slower ones.",
  "rk.try.turned": "Make the waves turn by 15° or more at the edge.",
  "rk.try.turned.why":
    "They came at {i}° and left at {r}°. The more the edge is turned and the shallower the water, the more they bend.",
  "rk.try.straight": "Make the waves slow down without turning at all.",
  "rk.try.straight.why":
    "With the edge at 0° a whole crest slows at once. It bends only if one end slows before the other.",
  "rk.try.ring": "Make the gap so narrow that what comes out is rings, as if from a dipper.",
  "rk.try.ring.why":
    "The gap is {a} cm and a wave {cm} cm. A gap of half a wave or less sends out rings.",
  "rk.try.shadow": "Now make the gap so wide that the barrier leaves a clear shadow.",
  "rk.try.shadow.why":
    "The gap is {n} waves wide, and the first still line is only {angle}° from straight on. Light has waves so short that every window is a wide gap, so its shadows look sharp.",
  "rk.try.stripe":
    "Open two gaps. Find a place past the barrier where the cork is quiet because the waves cancel.",
  "rk.try.stripe.why":
    "The cork is {n} waves further from one gap than from the other. This is how light through two slits makes dark stripes.",

  "rk.why.meet":
    "Water at any place does what both waves ask of it, added up. Where they arrive in step it goes twice as high, and where one is half a wave behind it stays still. The energy is not lost: what is missing from the quiet lines is found between them. n = (r₂ − r₁) ÷ λ is whole where they add up, and ends in a half where they cancel.",
  "rk.why.bounce":
    "At a hard wall the water can go up and down but not through, so every part of the wall sends a wave back. Together they make one that leaves at the angle it came, r = i. The same rule gives a hollow wall its focus, at half its radius, but only for the part of the wall near its middle.",
  "rk.why.bend":
    "As many crests must leave the edge each second as arrive, and they must meet along it. So where they go slower they are closer together, and lean more nearly along the edge: sin i ÷ sin r = v₁ ÷ v₂. Some of each wave is sent back too. In very shallow water the waves fade fast, because the water rubs on the glass.",
  "rk.why.spread":
    "Every point of the gap sends out rings, and what is seen is all of them added up. From a gap narrower than a wave they stay nearly in step every way, so the wave spreads all round. From a wide gap they cancel to the sides, at sin θ = λ ÷ a and beyond, and leave a beam.",

  "rk.walk.lead":
    "The school formula, v = √(gd), says that the speed depends on the depth alone. That holds for waves much longer than the water is deep. Shake the water faster and see.",
  "rk.walk.label": "How often the motor shakes the water, f",
  "rk.walk.formula": "By the formula, √(gd)",
  "rk.walk.full": "By the full model",
  "rk.walk.step": "what reading five waves to 1 mm at each end leaves unsure, {v} cm/s",
  "rk.walk.steps": "times what the ruler leaves unsure",
  "rk.walk.depth": "The waves are not long beside the depth",
  "rk.walk.depth.words":
    "At {cm} cm long, they do not stir the water all the way down, and lose {v} cm/s.",
  "rk.walk.skin": "The water's skin pulls the crests down",
  "rk.walk.skin.words": "Surface tension adds {v} cm/s.",
  "rk.walk.try":
    "The formula knows only the depth. Walk the frequency up until the waves no longer go at its speed.",
  "rk.walk.try.why":
    "Past {edge} Hz the formula is out by more than a careful reading. A ripple tank works at 5 to 20 Hz, so there the speed depends on the waves as well as on the water.",

  "rk.puzzle.speed": "Work out how fast the waves go",
  "rk.puzzle.speed.ask":
    "The depth is not told this time. The speed box shows how often the bar dips. Measure the waves, and work out their speed.",
  "rk.puzzle.speed.label": "Speed of the waves, v",
  "rk.puzzle.speed.hint.measure":
    "Pick up Measure the waves, under the stage. It says how long several waves are together.",
  "rk.puzzle.speed.hint.one":
    "Divide that length by the number of waves: that is λ, one wave. Then think how many go by in one second.",
  "rk.puzzle.speed.hint.all":
    "Speed is frequency times wavelength. Read f from the speed box, and multiply it by the length of one wave in centimetres.",
  "rk.puzzle.speed.why":
    "Each wave is {cm} cm long and {f} go by each second, so v = f × λ = {f} × {cm} = {v} cm/s.",
  "rk.puzzle.narrower": "Guess: a narrower gap",
  "rk.puzzle.narrower.ask":
    "Straight waves go through a gap 6 cm wide. It is then closed to 1 cm. What will come out?",
  "rk.puzzle.narrower.beam": "A narrower beam",
  "rk.puzzle.narrower.same": "The same spread, only weaker",
  "rk.puzzle.narrower.wide": "Waves that spread wider",
  "rk.puzzle.narrower.why":
    "Closing the gap makes the waves spread more, not less. It is now narrower than a wave, so it acts as one dipper and sends rings all round.",
  "rk.puzzle.often": "Guess: waves in shallow water",
  "rk.puzzle.often.ask":
    "A cork floats over the glass. The water there is made much shallower, and the waves slow down. How often will the cork bob?",
  "rk.puzzle.often.fewer": "Less often",
  "rk.puzzle.often.same": "As often as before",
  "rk.puzzle.often.more": "More often",
  "rk.puzzle.often.why":
    "Every crest the bar makes still has to go by, so the cork bobs as often as the bar dips. The waves are slower but closer together, and the two make up for each other.",
} as const;

addMessages(words);
