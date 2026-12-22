// The method of mixtures with a hot solid: its Introduction (LabRoom board).
import { addMessages } from "../index";

export const words = {
  "intro.method-of-mixtures-solid.ask.title": "How much heat can a piece of metal hold?",
  "intro.method-of-mixtures-solid.ask.text":
    "Heat a metal block in boiling water, then lower it into cold water. How far the water warms tells you how much heat the metal was holding.",
  "intro.method-of-mixtures-solid.ask.do":
    "You will weigh, heat, move and read, and find the metal's specific heat capacity, c. From c you can tell which metal it is.",
  "intro.method-of-mixtures-solid.ask.matters":
    "Engineers choose the metal for a cooking pot, an engine or a brake partly by how much heat it takes to warm it.",
  "intro.method-of-mixtures-solid.ask.know":
    "How to read a thermometer and a balance. Everything else is explained as you go.",
  "intro.method-of-mixtures-solid.try.title": "Lower it in and watch the heat move",
  "intro.method-of-mixtures-solid.try.text":
    "This block is copper, {block} g of it, in boiling water at {hot} °C. Choose how much cold water is in the cup, then move the block across.",
  "intro.method-of-mixtures-solid.try.cold": "Cold water in the cup",
  "intro.method-of-mixtures-solid.try.run": "Lower the block in",
  "intro.method-of-mixtures-solid.try.again": "Heat the block again",
  "intro.method-of-mixtures-solid.try.thermometer": "Thermometer",
  "intro.method-of-mixtures-solid.try.time": "Since the block went in",
  "intro.method-of-mixtures-solid.try.speed": "Time runs {speed} times faster here.",
  "intro.method-of-mixtures-solid.try.note.before":
    "The cold water is at {room} °C, the same as the room.",
  "intro.method-of-mixtures-solid.try.note.rising":
    "Rising. The block is giving its heat to the water, and to the cup.",
  "intro.method-of-mixtures-solid.try.note.settled":
    "It stops at {peak} °C. The block fell all the way from {hot} °C, and the water rose only {rise} °C.",
  "intro.method-of-mixtures-solid.try.more":
    "It takes far more heat to warm water than to warm the same mass of metal. Your own block may be a different metal.",
  "intro.method-of-mixtures-solid.bench":
    "The cup with {cold} g of cold water, and the thermometer at {temperature} °C.",
  "intro.method-of-mixtures-solid.closeUp": "The thermometer, close up: {temperature} °C.",
  "intro.method-of-mixtures-solid.plan.build": "Weigh the block, then the cup empty and with water",
  "intro.method-of-mixtures-solid.plan.measure":
    "Move the hot block across and read the temperature every minute",
  "intro.method-of-mixtures-solid.plan.tabulate": "Write time and temperature in a table",
  "intro.method-of-mixtures-solid.plan.plot": "Plot temperature against time and find the highest",
  "intro.method-of-mixtures-solid.plan.analyse": "Balance the heat lost and gained to get c",
  "intro.method-of-mixtures-solid.plan.report": "Say what you found, then write it up",
  "intro.method-of-mixtures-solid.word.c": "Specific heat capacity, c",
  "intro.method-of-mixtures-solid.word.c.means": "the heat that warms 1 kg of a thing by 1 °C.",
  "intro.method-of-mixtures-solid.word.calorimeter": "Calorimeter",
  "intro.method-of-mixtures-solid.word.calorimeter.means":
    "the metal cup, wrapped so that little heat gets out.",
  "intro.method-of-mixtures-solid.word.final": "Final temperature, T",
  "intro.method-of-mixtures-solid.word.final.means": "the highest the water reaches.",
} as const;

addMessages(words);
