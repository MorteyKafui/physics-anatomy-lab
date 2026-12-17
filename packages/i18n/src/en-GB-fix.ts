/**
 * English (en-GB) messages for Fix the experiment (design/mockups/FixExperiment.dc.html, approved
 * 17 December 2026). Registered by importing "@pa/i18n/fix" on the Fix the experiment screen only.
 * Every number is a parameter, worked out by packages/experiments; copy follows AGENTS.md rule 6.
 */
export const enGBFix = {
  "fix.title": "Fix the experiment",
  "fix.metaTitle": "Fix the experiment",
  "fix.where": "Fix the experiment · question {n} of {of} · not marked",
  "fix.back": "Back to the lab",
  "fix.ask": "What went wrong?",
  "fix.askNote":
    "Pick the cause. The model works out what that mistake does, so you can see which way it pushes the result.",
  "fix.noMarks":
    "No wrong answers lose marks here. Try every cause if you like: each one teaches a precaution.",
  "fix.causes": "Possible causes",
  "fix.undo": "Undo",
  "fix.next": "Next question",
  "fix.finish": "Finish",
  "fix.tried.one": "1 cause tried",
  "fix.tried.many": "{n} causes tried",
  "fix.seeIt": "Practise it in the lab: step {n}, {step}",
  "fix.precaution": "Precaution: {text}",
  "fix.tile.student": "{name}’s reading",
  "fix.tile.right": "a careful reading",
  "fix.tile.was": "was {value}",
  "fix.tile.same": "no change",
  "fix.tile.fine": "changes by less than the last figure",
  "fix.withCause": "With only this mistake, {result} would be {value}.",
  "fix.verdict.right": "Right: that explains it",
  "fix.verdict.wrong-way": "Not this one: it pushes {result} the other way",
  "fix.verdict.too-small": "Too small to explain it",
  "fix.verdict.too-big": "Too big to explain it",
  "fix.verdict.no-effect": "No effect on {result}",
  "fix.done.title": "You have worked through every question",
  "fix.done.text":
    "Each mistake you met is in this practical’s coach too. Try the practical again and watch for them.",
  "fix.done.again": "Start again",
  "fix.none": "This practical has no Fix the experiment questions yet.",

  // The simple pendulum.
  "fix.tile.simple-pendulum.length": "Length, l",
  "fix.tile.simple-pendulum.time": "t, counted as 20 swings",
  "fix.tile.simple-pendulum.period": "T = t / 20",
  "fix.tile.simple-pendulum.g": "g = 4π²l / T²",
  "fix.q.pendulum-high.name": "Ama",
  "fix.q.pendulum-high.title": "Ama’s g came out too high",
  "fix.q.pendulum-high.story":
    "Ama set l = {l} and timed 20 swings. Her g came out at {given}; done carefully on this bench it is {right}. Which mistake explains it?",
  "fix.q.pendulum-low.name": "Kwame",
  "fix.q.pendulum-low.title": "Kwame’s g came out low",
  "fix.q.pendulum-low.story":
    "Kwame set l = {l} and timed 20 swings. His g came out at {given}, not {right}. Which mistake explains it?",
  "fix.q.pendulum-very-low.name": "Efua",
  "fix.q.pendulum-very-low.title": "Efua’s g came out far too low",
  "fix.q.pendulum-very-low.story":
    "Efua set l = {l} and timed 20 swings. Her g came out at {given}, well below {right}. Which mistake explains it?",
  "fix.cause.simple-pendulum.count-from-one": "Counted “1” as the bob was let go, not “0”",
  "fix.why.simple-pendulum.count-from-one":
    "The first pass starts the count at zero. Counting “1” times one swing fewer, but t is still divided by 20, so T comes out short and g high.",
  "fix.rule.simple-pendulum.count-from-one": "count “0” as the bob first passes the mark.",
  "fix.cause.simple-pendulum.count-one-over": "Counted on to 21 before stopping",
  "fix.why.simple-pendulum.count-one-over":
    "One swing too many is timed and divided by 20, so T comes out long and g low.",
  "fix.rule.simple-pendulum.count-one-over": "stop the stopwatch on the count of 20.",
  "fix.cause.simple-pendulum.wide-swing": "Let it swing at 30°, not a few degrees",
  "fix.why.simple-pendulum.wide-swing":
    "A wide swing takes longer than T = 2π√(l/g) says, so g comes out low.",
  "fix.rule.simple-pendulum.wide-swing": "keep the swing under 10°.",
  "fix.cause.simple-pendulum.late-start": "Started the stopwatch a moment late",
  "fix.why.simple-pendulum.late-start":
    "A slow press makes t a fraction of a second short. Timing 20 swings keeps that small.",
  "fix.rule.simple-pendulum.late-start": "time 20 swings, and repeat the timing.",
  "fix.cause.simple-pendulum.rule-from-above": "Read the metre rule from above",
  "fix.why.simple-pendulum.rule-from-above":
    "Parallax moves l by a couple of millimetres, which hardly changes g.",
  "fix.rule.simple-pendulum.rule-from-above": "read the rule with your eye level with the mark.",
  "fix.cause.simple-pendulum.heavier-bob": "Used a heavier bob",
  "fix.why.simple-pendulum.heavier-bob":
    "The period does not depend on the bob’s mass, so g does not change.",
  "fix.rule.simple-pendulum.heavier-bob": "any small, dense bob will do: what matters is l.",

  // Ohm's law and the potentiometer.
  "fix.tile.ohms-law.E": "E, where the line meets the V axis",
  "fix.tile.ohms-law.r": "r = −1 / slope",
  "fix.q.ohms-e-high.name": "Esi",
  "fix.q.ohms-e-high.title": "Esi’s e.m.f. came out high",
  "fix.q.ohms-e-high.story":
    "Esi took readings at five jockey places and drew I against V. Her line meets the V axis at {given}; the cell’s e.m.f. is {right}. Which mistake explains it?",
  "fix.q.ohms-r-high.name": "Kojo",
  "fix.q.ohms-r-high.title": "Kojo’s internal resistance came out high",
  "fix.q.ohms-r-high.story":
    "Kojo’s line gives r = {given}; the cell’s internal resistance is {right}. Which mistake explains it?",
  "fix.q.ohms-e-slightly-high.name": "Adwoa",
  "fix.q.ohms-e-slightly-high.title": "Adwoa’s e.m.f. came out a little high",
  "fix.q.ohms-e-slightly-high.story":
    "Adwoa’s line meets the V axis at {given}, just above the cell’s {right}. Which mistake explains it?",
  "fix.cause.ohms-law.voltmeter-zero": "The voltmeter’s needle sat one division above zero",
  "fix.why.ohms-law.voltmeter-zero":
    "Every V reads one division high, so the line slides along the V axis: E moves, r does not.",
  "fix.rule.ohms-law.voltmeter-zero": "check each meter reads zero before you start.",
  "fix.cause.ohms-law.ammeter-zero": "The ammeter’s needle sat one division above zero",
  "fix.why.ohms-law.ammeter-zero":
    "Every I reads one division high. The line keeps its slope, so r stays, but it meets the V axis a little further out.",
  "fix.rule.ohms-law.ammeter-zero": "check each meter reads zero before you start.",
  "fix.cause.ohms-law.key-left-closed": "Left the key closed between readings",
  "fix.why.ohms-law.key-left-closed":
    "Current running all the time polarises the cell, and most at the larger currents, so the line tilts: r and E both come out high.",
  "fix.rule.ohms-law.key-left-closed": "open the key as soon as each reading is taken.",
  "fix.cause.ohms-law.scraped-wire": "Slid the jockey along the wire",
  "fix.why.ohms-law.scraped-wire":
    "A scraped wire changes where the readings fall on the line, not the line itself, so E and r stay.",
  "fix.rule.ohms-law.scraped-wire":
    "lift the jockey and press it down at each place; never slide it.",

  // The converging lens, with a screen and with two pins.
  "fix.tile.converging-lens.u": "u",
  "fix.tile.converging-lens.v": "v",
  "fix.tile.converging-lens.f": "f = uv / (u + v)",
  "fix.tile.converging-lens-pins.u": "u",
  "fix.tile.converging-lens-pins.v": "v",
  "fix.tile.converging-lens-pins.f": "f = uv / (u + v)",
  "fix.q.lens-long.name": "Kofi",
  "fix.q.lens-long.title": "Kofi’s focal length came out long",
  "fix.q.lens-long.story":
    "Kofi set the object 30 cm from the lens and found a sharp image. His f came out at {given}; the lens’s is {right}. Which mistake explains it?",
  "fix.q.lens-short.name": "Akosua",
  "fix.q.lens-short.title": "Akosua’s focal length came out short",
  "fix.q.lens-short.story":
    "Akosua’s f came out at {given}; the lens’s is {right}. Which mistake explains it?",
  "fix.q.lens-one-edge.name": "Yaw",
  "fix.q.lens-one-edge.title": "Yaw’s focal length came out a little long",
  "fix.q.lens-one-edge.story":
    "Yaw set the object 25 cm from the lens. His f came out at {given}, just over the lens’s {right}. Which mistake explains it?",
  "fix.q.pins-long.name": "Abena",
  "fix.q.pins-long.title": "Abena’s focal length came out long",
  "fix.q.pins-long.story":
    "Abena found the image of the object pin with the search pin. Her f came out at {given}; the lens’s is {right}. Which mistake explains it?",
  "fix.q.pins-parallax.name": "Kwaku",
  "fix.q.pins-parallax.title": "Kwaku’s focal length came out long",
  "fix.q.pins-parallax.story":
    "Kwaku’s u was read correctly, but his f came out at {given}, not {right}. Which mistake explains it?",
  "fix.q.pins-short.name": "Akua",
  "fix.q.pins-short.title": "Akua’s focal length came out short",
  "fix.q.pins-short.story":
    "Akua put the object pin 25 cm from the lens. Her f came out at {given}; the lens’s is {right}. Which mistake explains it?",
  "fix.cause.lens.far-edges": "Read u and v at the holders’ far edges, not their centre marks",
  "fix.why.lens.far-edges":
    "Each edge is half a holder’s width from its centre mark, so u and v both come out long.",
  "fix.rule.lens.far-edges": "read every distance at the holder’s centre mark.",
  "fix.cause.lens.near-edges": "Read u and v at the holders’ near edges",
  "fix.why.lens.near-edges":
    "u and v both come out short by half a holder’s width, so f comes out short.",
  "fix.rule.lens.near-edges": "read every distance at the holder’s centre mark.",
  "fix.cause.lens.far-edge-v": "Read only v at its holder’s far edge",
  "fix.why.lens.far-edge-v": "One edge makes v alone long: about half the change two edges make.",
  "fix.rule.lens.far-edge-v": "read every distance at the holder’s centre mark.",
  "fix.cause.lens.rule-at-angle": "Read the rule at an angle",
  "fix.why.lens.rule-at-angle":
    "Parallax moves a reading by a couple of millimetres, which hardly moves f.",
  "fix.rule.lens.rule-at-angle": "look straight down at the mark.",
  "fix.cause.lens.blurred-image":
    "Stopped the screen where the image still looked a little blurred",
  "fix.why.lens.blurred-image":
    "The image looks sharp over a short range of places, so v is off by a few millimetres at most.",
  "fix.rule.lens.blurred-image": "move the screen both ways and stop where the image is sharpest.",
  "fix.cause.lens.parallax-left": "Stopped the search pin before the parallax had gone",
  "fix.why.lens.parallax-left":
    "The search pin was left beyond the image, so v came out long by that much.",
  "fix.rule.lens.parallax-left":
    "move your head from side to side, and stop where the pin and the image move together.",

  // The method of mixtures: water at two temperatures.
  "fix.tile.method-of-mixtures.intercept": "Where the line meets the V axis",
  "fix.tile.method-of-mixtures.W": "W = −(intercept) − 50 cm³",
  "fix.q.water-w-negative.name": "Kwesi",
  "fix.q.water-w-negative.title": "Kwesi’s water equivalent came out negative",
  "fix.q.water-w-negative.story":
    "Kwesi drew V against 1/T for four cold volumes. His W came out at {given}; the calorimeter’s is {right}. A water equivalent cannot be negative. Which mistake explains it?",
  "fix.q.water-w-low.name": "Ama",
  "fix.q.water-w-low.title": "Ama’s water equivalent came out low",
  "fix.q.water-w-low.story":
    "Ama’s W came out at {given}; the calorimeter’s is {right}. Which mistake explains it?",
  "fix.q.water-w-high.name": "Yaa",
  "fix.q.water-w-high.title": "Yaa’s water equivalent came out high",
  "fix.q.water-w-high.story":
    "Yaa’s W came out at {given}; the calorimeter’s is {right}. Which mistake explains it?",
  "fix.cause.water.read-early": "Read the thermometer before it reached its highest",
  "fix.why.water.read-early":
    "Every rise comes out short by the same amount, which moves where the line meets the V axis a long way.",
  "fix.rule.water.read-early":
    "stir and watch until the reading stops rising, then read the highest.",
  "fix.cause.water.thermometer-at-angle": "Read the thermometer at an angle",
  "fix.why.water.thermometer-at-angle": "Parallax adds a little to every rise.",
  "fix.rule.water.thermometer-at-angle": "read with your eye level with the top of the mercury.",
  "fix.cause.water.cylinder-from-above": "Read the measuring cylinder from above",
  "fix.why.water.cylinder-from-above":
    "Every volume reads a little high, so the line slides up the V axis.",
  "fix.rule.water.cylinder-from-above": "read the bottom of the meniscus at eye level.",
  "fix.cause.water.hot-water-stood": "Let the hot water stand before pouring it in",
  "fix.why.water.hot-water-stood":
    "Cooler hot water makes every rise smaller in the same proportion: the line turns about where it meets the V axis, so W does not change.",
  "fix.rule.water.hot-water-stood": "pour the hot water in as soon as it is at its temperature.",

  // The method of mixtures: a hot solid.
  "fix.tile.method-of-mixtures-solid.final": "Highest temperature, θ",
  "fix.tile.method-of-mixtures-solid.c": "c of the solid",
  "fix.q.solid-c-high.name": "Kojo",
  "fix.q.solid-c-high.title": "Kojo’s specific heat capacity came out high",
  "fix.q.solid-c-high.story":
    "Kojo heated a copper block in boiling water and moved it into the calorimeter. His c came out at {given}; copper’s is {right}. Which mistake explains it?",
  "fix.q.solid-c-low.name": "Efua",
  "fix.q.solid-c-low.title": "Efua’s specific heat capacity came out low",
  "fix.q.solid-c-low.story":
    "Efua’s c for the copper block came out at {given}, not {right}. Which mistake explains it?",
  "fix.q.solid-c-very-low.name": "Yaw",
  "fix.q.solid-c-very-low.title": "Yaw’s specific heat capacity came out far too low",
  "fix.q.solid-c-very-low.story":
    "Yaw’s c for the copper block came out at {given}, well below {right}. Which mistake explains it?",
  "fix.cause.solid.water-carried": "Moved the solid across without shaking off the boiling water",
  "fix.why.solid.water-carried":
    "Boiling water carried in adds heat that the working puts down to the solid, so c comes out high.",
  "fix.rule.solid.water-carried": "shake the solid quickly before moving it across.",
  "fix.cause.solid.slow-transfer": "Took too long moving the solid across",
  "fix.why.solid.slow-transfer":
    "The solid cools in the air on the way, but the working still takes it at 100 °C, so c comes out low.",
  "fix.rule.solid.slow-transfer": "move the solid across quickly.",
  "fix.cause.solid.splashed": "Dropped the solid in, splashing water out",
  "fix.why.solid.splashed":
    "Less water takes up the heat, so it warms further and c comes out high.",
  "fix.rule.solid.splashed": "lower the solid in gently.",
  "fix.cause.solid.read-early": "Read the thermometer before it reached its highest",
  "fix.why.solid.read-early": "The highest temperature comes out low, so c comes out low.",
  "fix.rule.solid.read-early":
    "stir and watch until the reading stops rising, then read the highest.",
  "fix.cause.solid.thermometer-at-angle": "Read the thermometer at an angle",
  "fix.why.solid.thermometer-at-angle": "Parallax adds a little to the highest temperature.",
  "fix.rule.solid.thermometer-at-angle": "read with your eye level with the top of the mercury.",
} as const;
