// The simple pendulum's Introduction, as its board has it (LabRoom board).
import { addMessages } from "../index";

export const words = {
  "intro.simple-pendulum.ask.title": "How strong is gravity where you stand?",
  "intro.simple-pendulum.ask.text":
    "A ball on a thread can tell you. Its swings keep time, and only two things set how long one takes: the length of the thread and the pull of gravity.",
  "intro.simple-pendulum.ask.do":
    "You will time some swings, draw one graph, and read the strength of gravity, g, from its slope.",
  "intro.simple-pendulum.ask.matters":
    "Pendulums kept the world's best clocks running for more than two hundred years, and surveyors carried them to map how gravity changes from place to place.",
  "intro.simple-pendulum.ask.know":
    "How to read a ruler and a stopwatch. Everything else is explained as you go.",
  "intro.simple-pendulum.try.title": "Longer thread, slower swing",
  "intro.simple-pendulum.try.text":
    "Change the length and watch the bob. One full swing is there and back.",
  "intro.simple-pendulum.try.length": "Length of the thread, l",
  "intro.simple-pendulum.try.period": "Time for one swing, T",
  "intro.simple-pendulum.try.note.any":
    "Make the thread four times as long and the swing takes twice as long. That is why your graph will use T², not T: T² against l is a straight line, and straight lines are easy to read.",
  "intro.simple-pendulum.try.more": "A heavier bob would swing in the same time.",
  "intro.simple-pendulum.bench": "The pendulum swinging on a thread {length} cm long.",
  "intro.simple-pendulum.plan.build": "Put the stand together, from the base up",
  "intro.simple-pendulum.plan.measure": "Time {swings} swings at five lengths",
  "intro.simple-pendulum.plan.tabulate": "Turn each time into T, then T²",
  "intro.simple-pendulum.plan.plot": "Put five crosses on a graph and draw one line",
  "intro.simple-pendulum.plan.analyse": "Read the slope and work out g",
  "intro.simple-pendulum.plan.report": "Say what you found, then write it up",
  "intro.simple-pendulum.word.oscillation": "Oscillation",
  "intro.simple-pendulum.word.oscillation.means": "one full swing, there and back.",
  "intro.simple-pendulum.word.period": "Period, T",
  "intro.simple-pendulum.word.period.means": "the time for one oscillation.",
  "intro.simple-pendulum.word.slope": "Slope",
  "intro.simple-pendulum.word.slope.means": "how steep the line is, rise over run.",
} as const;

addMessages(words);
