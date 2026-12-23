// Glass block and prism: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.glass-and-prism.apparatus.title": "The ray box, the glass and the protractor",
  "sim.tour.glass-and-prism.apparatus.text":
    "A ray box sends a thin ray across the paper into a clear block. Drag it round, or use the arrow keys. Beside it is the same paper seen from straight above.",
  "sim.tour.glass-and-prism.change.title": "Angle, block, light and material",
  "sim.tour.glass-and-prism.change.text":
    "Change the angle, swap the block for a half round or a prism, choose the colour of the light, or make the block of something else.",
  "sim.tour.glass-and-prism.see.title": "See the angles",
  "sim.tour.glass-and-prism.see.text":
    "Under the stage, show the two angles, measured from the dashed line. Here you can put a letter on each part.",
  "sim.tour.glass-and-prism.time.title": "Pause the waves",
  "sim.tour.glass-and-prism.time.text":
    "The dashes are waves of light. Pause and compare them: in glass they are closer together, because light is slower there.",
  "sim.tour.glass-and-prism.graph.title": "How much it bends",
  "sim.tour.glass-and-prism.graph.text":
    "The line is the angle in the glass for each angle in the air; the red point is your ray. The other graphs make it a straight line, and show how far a prism turns the light.",

  "gp.name": "Glass block and prism",
  "gp.on": "with a ray box",
  "gp.question": "Why does light bend when it goes into glass?",
  "gp.lead":
    "Light is slower in glass. When a ray arrives at a slant, one side of it slows down before the other, so it swings round, like a trolley with one wheel in sand.",
  "gp.watch.glass": "degrees from the normal, in the block",
  "gp.watch.air": "degrees from the normal, back in air",
  "gp.watch.none": "light gets out",
  "gp.part.box": "Ray box: a lamp behind a narrow slit",
  "gp.part.block": "Clear block, half round or prism",
  "gp.part.paper": "Paper with a printed protractor",
  "gp.part.pack": "Power pack for the lamp",
  "gp.angle": "Angle of the ray, i",
  "gp.angle.air": "In air, from the normal",
  "gp.angle.inside": "Inside the half round, from the normal",
  "gp.shape": "Block",
  "gp.shape.block": "Block",
  "gp.shape.half": "Half round",
  "gp.shape.prism": "Prism",
  "gp.light": "Light",
  "gp.light.white": "White",
  "gp.light.650": "Red",
  "gp.light.532": "Green",
  "gp.light.450": "Blue",
  "gp.light.all": "Every colour together",
  "gp.material": "Made of",
  "gp.material.water": "Water",
  "gp.material.acrylic": "Acrylic",
  "gp.material.crown": "Glass",
  "gp.material.flint": "Flint glass",
  "gp.material.index": "Refractive index, n = {n} in this light",
  "gp.material.yellow": "Refractive index, n = {n} in yellow light",
  "gp.next": "Change the block",
  "gp.unit.degName": "degrees",
  "gp.unit.nm": "nm",
  "gp.unit.nmName": "nanometres",
  "gp.tool.angles": "Angles",
  "gp.tool.angles.does": "Marks the angles, i before the light bends and r after it.",
  "gp.layer.labels": "Labels on the parts",
  "gp.in.title": "From straight above",
  "gp.in.normal": "normal",
  "gp.read.index": "Refractive index, n",
  "gp.read.next": "Angle after bending, r",
  "gp.read.turned": "Turned from its first direction by",
  "gp.read.shift": "Moved sideways by",
  "gp.read.critical": "Critical angle, sin c = 1/n",
  "gp.read.spread": "Red to violet, on leaving",
  "gp.read.reflected": "Light reflected where it bends",
  "gp.read.none": "none: all of it is reflected",
  "gp.read.trapped": "it is reflected inside",
  "gp.read.onlyBlock": "only a block does this",
  "gp.read.onlyPrism": "only for a prism that lets it out",
  "gp.time.slowed": "Each dash is a wave, drawn far longer and far slower than light's.",
  "gp.bend.name": "Bending",
  "gp.bend.title": "The angle after against the angle before",
  "gp.bend.x": "Angle of the ray, i (°)",
  "gp.bend.y": "Angle after bending, r (°)",
  "gp.bend.caption": "Into the block it always bends toward the normal",
  "gp.bend.captionOut": "Out into air it bends away, until none gets out",
  "gp.bend.label": "Angle after bending against angle before. At {x} degrees it is {y} degrees",
  "gp.bend.none": "Angle after bending against angle before. At {x} degrees no light gets out",
  "gp.sines.name": "Straight line",
  "gp.sines.title": "The same, as sines",
  "gp.sines.x": "sin of the angle in the block",
  "gp.sines.y": "sin of the angle in air",
  "gp.sines.caption": "Its slope is the refractive index, {n}",
  "gp.sines.label":
    "Sine of the angle in air against sine of the angle in the block, a straight line of slope {n}",
  "gp.prism.name": "Prism",
  "gp.prism.title": "How far a prism turns this light",
  "gp.prism.y": "Turned by (°)",
  "gp.prism.caption": "It is never turned by less than {least}°",
  "gp.prism.label": "How far a prism turns the light. At {x} degrees it is turned by {y} degrees",
  "gp.prism.none": "How far a prism turns the light. At {x} degrees it is trapped inside",
  "gp.try.straight": "Find the one angle at which the ray goes into the block without bending.",
  "gp.try.straight.why":
    "Straight on, at 0°. Both sides of the ray slow down at the same moment, so it does not swing round. It is still slower inside: look at the dashes.",
  "gp.try.aside":
    "With the block, push the ray at least 30 mm to one side. Which way is it going when it comes out?",
  "gp.try.aside.why":
    "It is {mm} mm to one side, and going the same way as before, at {i}. The far face bends it back by just as much as the near face bent it, because the two are parallel.",
  "gp.try.trapped":
    "Choose the half round, and turn the ray until no light gets out through the flat face.",
  "gp.try.trapped.why":
    "Past {c} the light in the {what} cannot get out, and the flat face becomes a perfect mirror. This is total internal reflection. It carries light along the fibres that bring the internet.",
  "gp.try.colours": "Split white light into its colours, at least 1° from red to violet.",
  "gp.try.colours.why":
    "Red and violet leave {by}° apart. Glass slows violet a little more than red, so violet is turned further. White light was all of these colours together.",
  "gp.try.least": "With the prism, find the angle at which the light is turned least of all.",
  "gp.try.least.why":
    "{by}, with the ray crossing the prism evenly, {inside} from the normal at each face. Turn it either way and the light is turned more. This is how a refractive index is measured.",
  "gp.walk.lead":
    "Snell's law gives a material one refractive index, measured in yellow light. Here a prism is set to turn yellow light least. Change the colour and see if one number is enough.",
  "gp.walk.label": "Colour of the light, by its wavelength",
  "gp.walk.formula": "Turned by, with yellow light's index",
  "gp.walk.full": "Turned by, with this colour's own index",
  "gp.walk.step": "half a degree, as a protractor is read",
  "gp.walk.steps": "half degrees",
  "gp.walk.colour": "The index depends on the colour",
  "gp.walk.colour.words":
    "In this light it is {n}, not {yellow}. That turns the light by {by}° more or less.",
  "gp.walk.air": "Air slows light a little too",
  "gp.walk.air.words": "Its index is 1.0003, not 1. That changes the angle by {by}°.",
  "gp.walk.try":
    "Open Where the model breaks, and move from yellow toward violet until one index is wrong by half a degree.",
  "gp.walk.try.why":
    "The edge is {edge}. So a refractive index is only exact for one colour. It is why a simple lens gives a picture coloured edges, and why a rainbow has colours at all.",
  "gp.why":
    "Snell's law says sin i ÷ sin r is the same for every angle: the refractive index, n, which is how many times slower light goes in the material. Going in, light bends toward the normal; coming out, away from it. If it would have to bend past 90° to come out, it cannot, and all of it is reflected: that happens past the critical angle, where sin c = 1/n. The index is a little larger for violet light than for red, so a prism spreads white light into its colours.",
  "gp.figure.label":
    "Glass block and prism. Left and right arrows turn the ray. Space changes the block.",
  "gp.figure.value": "Ray at {deg} degrees from the normal",
  "gp.figure.hint": "Drag the ray box round",
  "gp.readout": "{shape}: i = {i}, r = {r}",
  "gp.readout.none": "{shape}: i = {i}, no light gets out",
  "gp.said.block": "A block with parallel faces is on the paper.",
  "gp.said.half": "A half round is on the paper. Light goes in through its curved side.",
  "gp.said.prism": "A prism with angles of 60 degrees is on the paper.",
} as const;

addMessages(words);
