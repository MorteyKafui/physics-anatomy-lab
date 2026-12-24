// The lenses: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.lenses.apparatus.title": "The lamp, the lens and the screen",
  "sim.tour.lenses.apparatus.text":
    "A lamp lights a letter F. The lens gathers its light onto a white screen. Drag the lamp or the screen along the bench, or use the arrow keys for the screen.",
  "sim.tour.lenses.change.title": "Screen, slide and lens",
  "sim.tour.lenses.change.text":
    "Move the screen or the lit slide, choose another lens, or close the lens down to a small hole in the middle.",
  "sim.tour.lenses.see.title": "See the light",
  "sim.tour.lenses.see.text":
    "Show the rays on the bench, and a letter on each part. Follow the rays, under the stage, shows them from the side.",
  "sim.tour.lenses.time.title": "Pause the light",
  "sim.tour.lenses.time.text":
    "Light crosses this bench in a few thousand-millionths of a second, so here it is always slowed. Pause to follow one ray.",
  "sim.tour.lenses.graph.title": "How blurred, and where it is sharp",
  "sim.tour.lenses.graph.text":
    "The line is how blurred the picture is at each place of the screen; the red point is your screen. The other graphs show where the picture is as the slide moves.",

  "le.name": "Lenses",
  "le.on": "on an optical bench",
  "le.question": "How does a lens make a picture?",
  "le.lead":
    "Light spreads out from every point of the slide. The lens bends it so that all the light from one point meets again at one point. Put the screen there and the picture is sharp.",
  "le.watch": "mm of blur",
  "le.part.raybox": "Lamp, with a lit letter F on its slide",
  "le.part.lens": "The lens, 4 cm across",
  "le.part.screen": "White screen",
  "le.part.rule": "Optical bench with a metre scale",
  "le.case": "Where the slide stands",
  "le.case.beyond": "Beyond 2F",
  "le.case.twice": "At 2F",
  "le.case.between": "Between F and 2F",
  "le.case.focus": "At F, the focus",
  "le.case.inside": "Inside F",
  "le.case.beyond.title": "The slide is further away than 2F",
  "le.case.twice.title": "The slide is at 2F, two focal lengths away",
  "le.case.between.title": "The slide is between F and 2F",
  "le.case.focus.title": "The slide is at F, the focus",
  "le.case.inside.title": "The slide is nearer than F",
  "le.case.beyond.kind": "Real: a screen can catch it",
  "le.case.twice.kind": "Real: a screen can catch it",
  "le.case.between.kind": "Real: a screen can catch it",
  "le.case.focus.kind": "No picture: the light leaves level",
  "le.case.inside.kind": "Virtual: only seen through the lens",
  "le.case.beyond.why":
    "Light from far away is nearly level when it arrives, so the lens brings it together soon after F. The picture is close to the lens, and small. A camera and your eye work like this.",
  "le.case.twice.why":
    "Here the two sides match. The picture is as far from the lens as the slide is, and just as tall. Move the slide either way and one grows as the other shrinks.",
  "le.case.between.why":
    "The light is spreading fast when it reaches the lens, so it takes longer to come together. The picture is further away than the slide, and larger. A projector works like this.",
  "le.case.focus.why":
    "The light spreads so fast that the lens can only make it level. Level rays never meet, so there is no picture on any screen. Turned round, this is how a torch throws a straight beam.",
  "le.case.inside.why":
    "The light spreads too fast for the lens to bring it together. It leaves still spreading, as if it came from a larger letter behind the slide. Look through the lens and you see that letter: a magnifying glass.",
  "le.happens.v.says":
    "One divided by the picture's distance is one divided by the focal length, less one divided by the slide's distance.",
  "le.happens.v": "{sum}, so v = {v} cm",
  "le.happens.v.none": "{sum}, so there is no v",
  "le.happens.m.says": "How many times taller it is: the picture's distance over the slide's.",
  "le.happens.m.back":
    "How many times taller it is: the picture's distance over the slide's, leaving out the minus. The minus only says the picture is on the slide's side.",
  "le.happens.v.thin":
    "One divided by the picture's distance is minus one divided by the focal length, less one divided by the slide's distance.",
  "le.happens.p": "{sum} = {p} D",
  "le.happens.p.says":
    "The lens's power, in dioptres (D): one divided by its focal length in metres. More power bends light more.",
  "le.happens.p.thin":
    "The lens's power, in dioptres (D): one divided by its focal length in metres. Minus means it spreads light out.",
  "le.thin.why":
    "A diverging lens is thinner in the middle, so it bends light outward. Light that was spreading spreads faster and never meets on a screen. It seems to come from a smaller letter, nearer the lens than the slide is. That is so wherever the slide stands. Glasses for short sight are lenses like this.",
  "le.happens.where": "Where the picture is",
  "le.happens.behind": "{cm} cm past the lens",
  "le.happens.front": "{cm} cm back, on the slide's side",
  "le.happens.kind": "What kind it is",
  "le.happens.up": "Which way up",
  "le.happens.over": "Upside down",
  "le.happens.upright": "The right way up",
  "le.happens.size": "How tall, from the letter to the picture",
  "le.happens.tall": "{from} cm → {to} cm",
  "le.happens.larger": "larger",
  "le.happens.smaller": "smaller",
  "le.happens.same": "the same",
  "le.happens.none": "none",
  "le.screen": "Lens to screen",
  "le.object": "Slide to lens, u",
  "le.focal": "Its focal length, f",
  "le.focal.note": "Its power is {p}. A shorter focal length is a stronger lens",
  "le.shape": "Shape of the lens",
  "le.shape.thick": "Converging",
  "le.shape.thin": "Diverging",
  "le.shape.thick.note": "Thicker in the middle: it brings light together",
  "le.shape.thin.note": "Thinner in the middle: it spreads light out. Its f counts as minus",
  "le.opening": "How wide the lens is open",
  "le.opening.note": "{light}% of the light gets through",
  "le.cover": "Cover or uncover half",
  "le.focus": "Focus it for me",
  "le.unit.cm": "cm",
  "le.unit.cmName": "centimetres",
  "le.unit.mm": "mm",
  "le.tool.rays": "Follow the rays",
  "le.tool.rays.does":
    "Shows the light from the side: orange from the top of the letter, blue from its foot.",
  "le.tool.drawn": "Three rays",
  "le.tool.drawn.does":
    "Draws only the three rays used in exam drawings. Where they meet, or seem to have come from, is the picture.",
  "le.layer.beam": "Rays on the bench",
  "le.layer.labels": "Labels on the parts",
  "le.in.side": "From the side",
  "le.in.taller": "Heights drawn {n} times larger",
  "le.in.front": "What the screen shows",
  "le.in.focus": "focus",
  "le.in.f": "F",
  "le.in.twice": "2F",
  "le.in.picture": "Picture",
  "le.in.unreal": "Seems to be here",
  "le.in.unrealShort": "Seems here",
  "le.read.image": "Where the picture is, v = uf/(u − f)",
  "le.read.times": "Times larger, m = v/u",
  "le.read.height": "The picture's height",
  "le.read.range": "Looks sharp with the screen at",
  "le.read.fromTo": "{from} to {to} cm",
  "le.read.power": "Power of the lens, P = 1/f",
  "le.read.light": "Light through the lens",
  "le.read.kind": "On the screen",
  "le.read.none": "none a screen can catch",
  "le.read.behind": "{cm} cm in front of the lens",
  "le.read.kind.sharp": "Sharp, and upside down",
  "le.read.kind.near": "Blurred: the light has not met yet",
  "le.read.kind.far": "Blurred: the light has met and spread again",
  "le.read.kind.level": "Blurred: the light leaves level and never meets",
  "le.read.kind.unreal": "Blurred: the light is still spreading",
  "le.time.slowed": "Drawn 3,000 million times slower than light really goes.",
  "le.blur.name": "Blur",
  "le.blur.title": "How blurred the picture is",
  "le.blur.x": "Lens to screen (cm)",
  "le.blur.y": "Blur (mm)",
  "le.blur.caption": "The line is this set-up; points off it were made with another",
  "le.blur.label": "Blur against the screen's place. At {x} cm each point spreads over {y} mm",
  "le.place.name": "Where it is",
  "le.place.title": "Where the picture is",
  "le.place.x": "Slide to lens, u (cm)",
  "le.place.y": "Lens to picture, v (cm)",
  "le.place.caption": "The nearer the slide comes to the focus, the further the picture goes",
  "le.place.thin": "This picture is on the slide's side, always nearer than the focus",
  "le.place.label.thin":
    "Where the picture is. With the slide at {x} cm it is {y} cm from the lens, on the slide's side",
  "le.place.label": "Where the picture is. With the slide at {x} cm it is {y} cm from the lens",
  "le.place.none": "Where the picture is. With the slide at {x} cm no screen can catch one",
  "le.straight.name": "Straight line",
  "le.straight.title": "The same, as 1/v against 1/u",
  "le.straight.x": "1/u (cm⁻¹)",
  "le.straight.y": "1/v (cm⁻¹)",
  "le.straight.caption": "It meets both axes at 1/f = {p} cm⁻¹",
  "le.straight.thin": "It climbs from 1/f = {p} cm⁻¹, leaving out the minus signs",
  "le.straight.label.thin":
    "1/v against 1/u without the minus signs, a straight line that climbs from {p} per centimetre",
  "le.straight.label":
    "1/v against 1/u, a straight line that meets both axes at {p} per centimetre",
  "le.try.sharp": "Move the screen until the letter F is sharp. Which way up is it?",
  "le.try.sharp.why":
    "Sharp with the screen {cm} cm from the lens, and upside down: light from the top of the slide goes down through the middle of the lens to the foot of the screen.",
  "le.try.half":
    "Now cover half the lens and keep the picture sharp. Guess first: which half of the letter goes?",
  "le.try.half.why":
    "Neither. Every part of the lens gets light from every point of the letter, so the half left open still makes the whole picture. It is only dimmer.",
  "le.try.bigger": "Make a sharp picture at least twice as tall as the letter.",
  "le.try.bigger.why":
    "{times} times as tall, with the slide {u} cm from the lens. Between f and 2f, here {f} and {two} cm, the picture is further away than the slide, and larger. A projector works like this.",
  "le.try.none": "Find where to put the slide so that no screen can catch a picture.",
  "le.try.none.why":
    "At {u} cm the slide is no further than the focus, {f} cm. The lens cannot bend the light enough to meet. Look through the lens from the other side and you would see the letter larger and the right way up: a magnifying glass.",
  "le.try.deep":
    "Make the picture look sharp over at least 5 cm of the bench, without touching the screen.",
  "le.try.deep.why":
    "Sharp from {from} to {to} cm. Through a small opening the light meets in a narrow cone, so it hardly spreads on either side. The price is light: only {light}% gets through. A camera makes the same trade.",
  "le.try.thin":
    "Change to a diverging lens and move the slide at least 10 cm. Can you get a picture on the screen, or one larger than the letter?",
  "le.try.thin.why":
    "Neither. With the slide {u} cm away the picture seems to be {v} cm away on the same side, and {tall} cm tall, not {whole}. Look through the lens and you see it, small and the right way up. The spy hole in a door works like this.",
  "le.puzzle.unmarked": "Find an unmarked lens's focal length",
  "le.puzzle.unmarked.ask":
    "Someone has lost the label of this converging lens. Use the bench to find its focal length, to within half a centimetre.",
  "le.puzzle.unmarked.hint.sharp":
    "Move the screen until the letter is sharp. The number to watch is then close to 0.",
  "le.puzzle.unmarked.hint.read":
    "With the letter sharp, read two distances: slide to lens, u, and lens to screen, v.",
  "le.puzzle.unmarked.hint.all":
    "With the letter sharp, multiply u by v, then divide by u and v added together: f = u × v ÷ (u + v).",
  "le.puzzle.unmarked.why":
    "With the slide {u} cm from the lens, the letter is sharp {v} cm behind it, and {u} × {v} ÷ ({u} + {v}) = {f} cm.",
  "le.puzzle.nearer": "Guess: bring the slide nearer",
  "le.puzzle.nearer.ask":
    "The slide stands at 2F, and its picture is sharp and as tall as the letter. The slide will move nearer the lens, to between F and 2F, and the screen will follow to keep the picture sharp. What will the picture do?",
  "le.puzzle.nearer.shrinks": "Shrink, with the screen nearer the lens",
  "le.puzzle.nearer.same": "Stay the same size",
  "le.puzzle.nearer.grows": "Grow, with the screen further from the lens",
  "le.puzzle.nearer.why":
    "The nearer slide sends light that is spreading faster, so the lens needs longer to bring it together. The screen had to move further away, and by then the picture had grown to more than twice the letter's height.",
  "le.walk.lead":
    "1/f = 1/u + 1/v takes every ray through the lens to the same focus. A lens has round faces, and light through its edge is bent too much. Here light from far away comes in level, in one colour.",
  "le.walk.label": "How wide the lens is open",
  "le.walk.formula": "Where they should all meet, or seem to come from, f",
  "le.walk.full": "Where light through the edge of the opening does",
  "le.walk.step": "one 1 mm mark on the bench's scale",
  "le.walk.steps": "marks on the scale",
  "le.walk.round": "The faces of the lens are round",
  "le.walk.round.words":
    "Light near the edge meets the glass at a steeper angle and is bent too much. It meets {mm} mm too soon.",
  "le.walk.round.thin":
    "Light near the edge meets the glass at a steeper angle and is bent too much. It seems to come from {mm} mm too near.",
  "le.walk.thick": "The lens has a thickness",
  "le.walk.thick.words":
    "The formula takes the lens to be flat. Measured from the middle of the glass, the focus is {mm} mm further away.",
  "le.walk.thick.thin":
    "The formula takes the lens to be flat. Measured from the middle of the glass, the focus is {mm} mm out.",
  "le.walk.try":
    "Open Where the model breaks, and open the lens until light through its edge misses the focus by a mark you can see.",
  "le.walk.try.why":
    "The edge is {edge}. Past it no screen place is perfectly sharp, so good cameras use several lenses together, or close the opening.",
  "le.why":
    "Light leaves each point of the slide in every direction. The lens bends what reaches it, more towards its edge, so that light from one point meets again at one point: 1/f = 1/u + 1/v, with u from slide to lens and v from lens to picture. A screen nearer or further than v cuts the light before or after it meets, so each point becomes a patch and the picture blurs. The picture is v/u times as tall as the slide.",
  "le.figure.label":
    "Lenses. Left and right arrows move the screen along the bench. Space covers half the lens, or uncovers it.",
  "le.figure.value": "Screen {cm} centimetres from the lens",
  "le.figure.hint": "Drag the lamp or the screen along the bench",
  "le.readout": "u = {u} cm, v = {v} cm",
  "le.readout.none": "u = {u} cm, no picture to catch",
  "le.said.covered": "A card covers the top half of the lens.",
  "le.said.open": "The whole lens is uncovered.",
  "le.said.focus": "The screen is at {cm} cm, where the light meets.",
  "le.said.off": "The light meets where this bench does not reach. Move the slide.",
  "le.said.thin": "A diverging lens only spreads the light, so no screen can catch a picture.",
  "le.said.none": "With the slide this close, the light never meets on a screen.",
} as const;

addMessages(words);
