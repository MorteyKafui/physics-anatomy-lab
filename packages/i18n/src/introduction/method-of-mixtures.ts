// The method of mixtures experiment's Introduction (LabRoom board).
import { addMessages } from "../index";

export const words = {
  "intro.method-of-mixtures.ask.title": "How much heat does the cup itself steal?",
  "intro.method-of-mixtures.ask.text":
    "Hot water poured into cold warms the cup too. The cup behaves as if it were a little extra water.",
  "intro.method-of-mixtures.ask.do":
    "You will pour hot water into four amounts of cold, read the highest temperature each time, and draw one graph. It gives the cup's share, called its water equivalent, W.",
  "intro.method-of-mixtures.ask.matters":
    "Anyone who measures heat, in food or in a fuel, has to allow for the heat their container kept.",
  "intro.method-of-mixtures.ask.know":
    "How to read a thermometer. Everything else is explained as you go.",
  "intro.method-of-mixtures.try.title": "Pour, stir and watch it settle",
  "intro.method-of-mixtures.try.text":
    "Choose how much cold water is in the cup. Then pour in {hotVolume} cm³ of water at {hot} °C.",
  "intro.method-of-mixtures.try.cold": "Cold water in the cup, V",
  "intro.method-of-mixtures.try.run": "Pour the hot water in",
  "intro.method-of-mixtures.try.again": "Empty it and start again",
  "intro.method-of-mixtures.try.thermometer": "Thermometer",
  "intro.method-of-mixtures.try.time": "Since you poured",
  "intro.method-of-mixtures.try.speed": "Time runs {speed} times faster here.",
  "intro.method-of-mixtures.try.note.before":
    "The cold water is at {room} °C, the same as the room.",
  "intro.method-of-mixtures.try.note.rising":
    "Rising. The hot water is giving heat to the cold water, and to the cup.",
  "intro.method-of-mixtures.try.note.settled":
    "It stops at {peak} °C, {rise} °C warmer than it began. This highest reading is the one you will take.",
  "intro.method-of-mixtures.try.more":
    "Try it with more cold water. The same heat has more to warm, so the rise is smaller.",
  "intro.method-of-mixtures.bench":
    "The cup in its lagging with {cold} cm³ of cold water, and the thermometer at {temperature} °C.",
  "intro.method-of-mixtures.closeUp": "The thermometer, close up: {temperature} °C.",
  "intro.method-of-mixtures.plan.build": "Measure out the water and put the lid on",
  "intro.method-of-mixtures.plan.measure":
    "Pour, stir and read the highest temperature, four times",
  "intro.method-of-mixtures.plan.tabulate": "Work out each rise T, then 1/T",
  "intro.method-of-mixtures.plan.plot": "Plot V against 1/T and carry the line back to the V axis",
  "intro.method-of-mixtures.plan.analyse": "Find W from where the line meets that axis",
  "intro.method-of-mixtures.plan.report": "Say what you found, then write it up",
  "intro.method-of-mixtures.word.calorimeter": "Calorimeter",
  "intro.method-of-mixtures.word.calorimeter.means":
    "the metal cup, wrapped so that little heat gets out.",
  "intro.method-of-mixtures.word.equivalent": "Water equivalent, W",
  "intro.method-of-mixtures.word.equivalent.means":
    "the amount of water that would take the same heat as the cup.",
  "intro.method-of-mixtures.word.rise": "Rise, T",
  "intro.method-of-mixtures.word.rise.means": "how much warmer the water gets.",
} as const;

addMessages(words);
