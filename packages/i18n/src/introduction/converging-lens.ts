// The converging lens (with a screen) experiment's Introduction (LabRoom board).
import { addMessages } from "../index";

export const words = {
  "intro.converging-lens.ask.title": "Where does a lens make a picture?",
  "intro.converging-lens.ask.text":
    "Light from a lamp goes through the lens and meets again at one place. Move a screen to that place and a sharp picture appears on it.",
  "intro.converging-lens.ask.do":
    "You will find the sharp picture for five places of the lamp and draw one graph. It gives the focal length of the lens, f.",
  "intro.converging-lens.ask.matters":
    "Every camera, projector and pair of reading glasses is made with a lens of the right focal length for its job.",
  "intro.converging-lens.ask.know": "How to read a ruler. Everything else is explained as you go.",
  "intro.converging-lens.try.title": "One place, one sharp picture",
  "intro.converging-lens.try.text":
    "The lamp is {u} cm from the lens. Move the screen and watch the picture on it, shown close up.",
  "intro.converging-lens.try.screen": "Lens to screen, v",
  "intro.converging-lens.try.picture": "The picture is",
  "intro.converging-lens.try.picture.sharp": "sharp",
  "intro.converging-lens.try.picture.blurred": "blurred",
  "intro.converging-lens.try.note.near":
    "The screen is too close. The light has not met yet, so each point is a blurred patch.",
  "intro.converging-lens.try.note.far":
    "The screen is too far. The light has met and is spreading out again.",
  "intro.converging-lens.try.note.sharp":
    "There it is. The light from each point of the lamp meets here, and nowhere else.",
  "intro.converging-lens.try.more":
    "Move the lamp further away and this place comes closer to the lens. Your graph will show how the two distances are tied together.",
  "intro.converging-lens.bench":
    "The lamp, the lens and the screen on the bench, the screen {v} cm from the lens. The picture on it is {picture}.",
  "intro.converging-lens.closeUp": "The screen, close up. The picture is {picture}.",
  "intro.converging-lens.plan.build": "Put the lamp, the lens and the screen in line",
  "intro.converging-lens.plan.measure": "Find the sharp picture for five places of the lamp",
  "intro.converging-lens.plan.tabulate": "Turn each distance into 1/u and 1/v",
  "intro.converging-lens.plan.plot": "Plot 1/v against 1/u and draw one line",
  "intro.converging-lens.plan.analyse": "Read where the line meets the axes and work out f",
  "intro.converging-lens.plan.report": "Say what you found, then write it up",
  "intro.converging-lens.word.image": "Image",
  "intro.converging-lens.word.image.means": "the picture the lens makes.",
  "intro.converging-lens.word.u": "Object distance, u",
  "intro.converging-lens.word.u.means": "from the lamp to the lens.",
  "intro.converging-lens.word.v": "Image distance, v",
  "intro.converging-lens.word.v.means": "from the lens to the sharp picture.",
  "intro.converging-lens.word.f": "Focal length, f",
  "intro.converging-lens.word.f.means":
    "how far behind the lens light from very far away comes together.",
} as const;

addMessages(words);
