// The converging lens with two pins: its Introduction (LabRoom board).
import { addMessages } from "../index";

export const words = {
  "intro.converging-lens-pins.ask.title": "Can you find a picture you cannot touch?",
  "intro.converging-lens-pins.ask.text":
    "The lens makes a picture of a pin in mid-air, with no screen to catch it. Put a second pin at that place and the two stay together, however you move your head.",
  "intro.converging-lens-pins.ask.do":
    "You will find that place for four places of the first pin and draw one graph. Its slope is the focal length of the lens, f.",
  "intro.converging-lens-pins.ask.matters":
    "Cross-wires in a telescope are set in the same way, so that they do not drift across the view when the eye moves.",
  "intro.converging-lens-pins.ask.know":
    "How to read a ruler. Everything else is explained as you go.",
  "intro.converging-lens-pins.try.title": "Together, or apart?",
  "intro.converging-lens-pins.try.text":
    "You are looking through the lens. Move your eye from side to side and see if the two pins part. Then move the search pin until they never do.",
  "intro.converging-lens-pins.try.eye": "Your eye, to the side",
  "intro.converging-lens-pins.try.pin": "Lens to search pin, y",
  "intro.converging-lens-pins.try.seen": "The two pins look",
  "intro.converging-lens-pins.try.seen.together": "together",
  "intro.converging-lens-pins.try.seen.apart": "apart",
  "intro.converging-lens-pins.try.note.middle":
    "From straight behind, the pins look together wherever the search pin is. Move your eye to the side to find out if they really are.",
  "intro.converging-lens-pins.try.note.near":
    "They part, so the search pin is not at the picture. It is too close to the lens: move it further away.",
  "intro.converging-lens-pins.try.note.far":
    "They part, so the search pin is not at the picture. It is too far from the lens: move it closer.",
  "intro.converging-lens-pins.try.note.clear":
    "They stay together wherever your eye is. The search pin is standing where the picture is.",
  "intro.converging-lens-pins.try.more":
    "This is called no parallax. It finds a picture in empty air, with no screen at all.",
  "intro.converging-lens-pins.bench":
    "The two pins and the lens on the bench, the search pin {y} cm from the lens. Through the lens, the pins look {seen}.",
  "intro.converging-lens-pins.view": "What your eye sees through the lens: the pins are {seen}.",
  "intro.converging-lens-pins.plan.build": "Put the two pins and the lens in line",
  "intro.converging-lens-pins.plan.measure": "Find the picture by no parallax, four times",
  "intro.converging-lens-pins.plan.tabulate": "Work out xy and x + y for each pair",
  "intro.converging-lens-pins.plan.plot": "Plot xy against x + y and draw one line",
  "intro.converging-lens-pins.plan.analyse": "Read the slope: it is f",
  "intro.converging-lens-pins.plan.report": "Say what you found, then write it up",
  "intro.converging-lens-pins.word.parallax": "Parallax",
  "intro.converging-lens-pins.word.parallax.means":
    "two things seeming to move apart as you move your eye.",
  "intro.converging-lens-pins.word.image": "Real image",
  "intro.converging-lens-pins.word.image.means": "the picture the lens makes in the air.",
  "intro.converging-lens-pins.word.f": "Focal length, f",
  "intro.converging-lens-pins.word.f.means":
    "how far behind the lens light from very far away comes together.",
} as const;

addMessages(words);
