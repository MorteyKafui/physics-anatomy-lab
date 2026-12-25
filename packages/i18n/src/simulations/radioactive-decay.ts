// Radioactive decay: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.radioactive-decay.apparatus.title": "A source and a clicking counter",
  "sim.tour.radioactive-decay.apparatus.text":
    "A sealed source stands in a block of lead, and a Geiger tube points at it. Each time the tube catches something the counter goes up by one, and with the sound on it clicks. Drag the tube along its rail. Beside the bench are the nuclei themselves.",
  "sim.tour.radioactive-decay.change.title": "Distance, source and nuclei",
  "sim.tour.radioactive-decay.change.text":
    "Change how far off the tube is, which source it is, and how many nuclei there are to begin with. Take a fresh source to run it again with other luck.",
  "sim.tour.radioactive-decay.see.title": "More to see",
  "sim.tour.radioactive-decay.see.text":
    "Show or hide the nuclei under the stage. Here you can put a letter on each part.",
  "sim.tour.radioactive-decay.time.title": "Minutes go by in seconds",
  "sim.tour.radioactive-decay.time.text":
    "These sources take minutes to decay. Watch at the real speed, or 10 or 50 times faster.",
  "sim.tour.radioactive-decay.graph.title": "Chance, and the curve it follows",
  "sim.tour.radioactive-decay.graph.text":
    "What really happens draws itself beside the smooth curve. With many nuclei you can hardly tell them apart. With few you can.",

  "rd.name": "Radioactive decay",
  "rd.on": "chance, and a clicking counter",
  "rd.question": "If nobody can say when, how can we know how many?",
  "rd.lead":
    "Nothing can tell you when one nucleus will decay. But each has the same chance every second, so out of a great many, half are gone after a time that is always the same: the half-life.",
  "rd.watch": "s half-life",
  "rd.unit.cm": "centimetres",
  "rd.unit.s": "seconds",
  "rd.unit.each": "each second",
  "rd.time.axis": "Time (s)",
  "rd.time.note": "This is its real speed.",
  "rd.rate.one": "Real speed",
  "rd.rate.ten": "10× faster",
  "rd.rate.fifty": "50× faster",

  "rd.distance": "From the source to the tube, d",
  "rd.distance.note": "The tube's window catches {p}% of all that comes off",
  "rd.source": "The source, and its half-life",
  "rd.source.radon": "Radon-220, {h} s",
  "rd.source.protactinium": "Protactinium-234m, {h} s",
  "rd.source.barium": "Barium-137m, {h} s",
  "rd.nuclei": "Nuclei to begin with, N₀",
  "rd.nuclei.note": "A real source has far more, millions of millions",
  "rd.fresh": "Take a fresh source",
  "rd.fresh.said": "A fresh source of the same kind, with as many nuclei.",
  "rd.run.release": "Start counting",
  "rd.run.hold": "Start again",
  "rd.run.said": "The counter is counting.",
  "rd.run.end": "Five half-lives have gone by. About 1 in 32 of the nuclei are left.",
  "rd.hint": "Drag the tube along its rail",

  "rd.tool.nuclei": "Nuclei",
  "rd.tool.nuclei.does": "The nuclei themselves, and which have decayed",
  "rd.layer.labels": "Letters on the parts",
  "rd.part.source": "Sealed source in a block of lead",
  "rd.part.tube": "Geiger tube, with its window toward the source",
  "rd.part.rail": "Rail, marked in centimetres from the source",
  "rd.part.counter": "Counter: all the counts, and counts each second",
  "rd.figure.label":
    "A radioactive source in a block of lead at the end of a rail, with a Geiger tube {d} cm from it, joined to a counter",
  "rd.in.title": "The nuclei",
  "rd.in.hidden": "The nuclei are hidden until you have found the half-life",
  "rd.in.reads": "{n} left of {all}",
  "rd.in.each": "Each dot is {n} nuclei",
  "rd.in.left": "Not yet",
  "rd.in.gone": "Decayed",
  "rd.in.label":
    "The nuclei as dots. As time goes by one after another changes colour as it decays, in no order that anyone could foretell.",

  "rd.formula.chance":
    "The chance of any one nucleus decaying in the next second. T is the half-life",
  "rd.formula.activity":
    "How many decay each second at the start: the chance, times how many there are",
  "rd.formula.left": "After three half-lives, {t} s, it has halved three times",
  "rd.row.arrive": "Reach the tube at the start",
  "rd.row.shows": "The counter shows",
  "rd.row.missed": "misses {p}%",
  "rd.row.wander": "Left after one half-life",
  "rd.row.wander.value": "about {n}, give or take {d}",
  "rd.is.few": "So few that chance shows",
  "rd.is.many": "So many that chance evens out",
  "rd.why.few":
    "Each nucleus decays or does not, like tossing a coin. With so few, runs of luck are plain to see, and no two sources do the same. The counter clicks on even when they are all gone: a little radiation comes from rocks, air and space.",
  "rd.why.many":
    "Each nucleus is still a matter of chance, but with so many the luck evens out. The more there are, the closer they keep to the curve.",
  "rd.why.missed":
    "After each count the tube is blind for a moment. When they come so fast, many arrive while it is blind and are never counted.",

  "rd.read.half": "Half-life, T",
  "rd.read.lambda": "Chance each second, λ",
  "rd.read.activity": "Decays at the start, A",
  "rd.read.arrive": "Reach the tube at the start",
  "rd.read.shows": "The counter shows, at the start",
  "rd.read.background": "Of those, from rocks, air and space",
  "rd.read.is": "Now",

  "rd.graph.y": "Counts each second",
  "rd.graph.distance": "Distance",
  "rd.graph.distance.title": "Counts at each distance",
  "rd.graph.distance.x": "From the source to the tube, d (cm)",
  "rd.graph.distance.caption": "Twice as far off, about a quarter as many",
  "rd.graph.distance.label": "At {d} cm the counter shows about {r} at the start.",
  "rd.graph.missed": "Missed",
  "rd.graph.missed.title": "What the counter misses",
  "rd.graph.missed.x": "Reach the tube each second",
  "rd.graph.missed.y": "Shown each second",
  "rd.graph.missed.caption": "Straight at first. Then more and more arrive while the tube is blind",
  "rd.graph.missed.label": "{a} reach the tube and the counter shows {r}.",

  "rd.track.real": "Really",
  "rd.track.curve": "On average",
  "rd.track.left": "Nuclei left",
  "rd.track.left.title": "Nuclei left",
  "rd.track.left.y": "Nuclei left, N",
  "rd.track.left.label":
    "The number of nuclei left halves in each half-life. What really happens wanders about the smooth curve, more so with few nuclei.",
  "rd.track.rate": "Count rate",
  "rd.track.rate.title": "Counts each second",
  "rd.track.rate.label":
    "The count rate falls by half in each half-life, wandering up and down by chance, toward the few counts that come from all about.",

  "rd.walk.lead":
    "You would think that a counter counts everything that comes in. But for a moment after each count a Geiger tube is blind. When few arrive that does not matter.",
  "rd.walk.label": "How many reach the tube each second",
  "rd.walk.formula": "Counted of each 1000, if none were missed",
  "rd.walk.full": "Counted of each 1000, really",
  "rd.walk.step": "20 in each 1000",
  "rd.walk.steps": "steps of 20",
  "rd.walk.blind": "The tube is blind after each count",
  "rd.walk.blind.words":
    "It is blind for {ms} ms each time, and misses {n} of each 1000 that arrive.",
  "rd.walk.try": "Send more to the tube until it misses enough to matter.",
  "rd.walk.try.why":
    "Past {edge} it misses more than 1 in 50. Someone who trusted the counter next to a strong source would think it weaker than it is, which is dangerous. Real instruments correct for it.",

  "rd.try.far":
    "Start the count and listen to it slow down. Then move the tube twice as far from the source. What happens to the count rate?",
  "rd.try.far.why":
    "It falls to about a quarter: {from} became {to} at the start. What comes off spreads out in all directions, so at twice the distance it covers four times the area. Keeping your distance is the simplest protection there is.",
  "rd.try.few": "Begin with only 20 nuclei, and run it. Does it follow the curve?",
  "rd.try.few.why":
    "Only roughly. The curve is an average, and with 20 nuclei luck counts for a lot. Nothing is wrong with the law: it never said more than how likely.",
  "rd.try.fresh":
    "Take a fresh source, the same in every way, and run it again. Is it the same as before?",
  "rd.try.fresh.why":
    "No. The nuclei are alike and the half-life is the same, but which of them go, and when, is chance every time.",
  "rd.try.missed":
    "Make the counter miss at least one in five. Give it as much to count as you can.",
  "rd.try.missed.why":
    "{a} reach the tube each second and it shows {r}. After each count it is blind for a fifth of a millisecond.",

  "rd.puzzle.twice": "Ten times as many",
  "rd.puzzle.twice.ask":
    "There are 2000 nuclei. The source is about to be changed for one with 20 000 of the same kind. What will the half-life be?",
  "rd.puzzle.twice.longer": "Longer",
  "rd.puzzle.twice.same": "The same",
  "rd.puzzle.twice.shorter": "Shorter",
  "rd.puzzle.twice.why":
    "Each nucleus has the same chance whatever the others do. Ten times as many decay each second, but there are ten times as many to go.",
  "rd.puzzle.two": "Two half-lives",
  "rd.puzzle.two.ask":
    "The source is about to be changed for radon-220, with a half-life of 55.6 s. How much of it will be left after two half-lives, 111 s?",
  "rd.puzzle.two.none": "None",
  "rd.puzzle.two.quarter": "About a quarter",
  "rd.puzzle.two.third": "About a third",
  "rd.puzzle.two.why":
    "After one half-life half are left, and after another half of those: a quarter. It is never quite nothing.",
  "rd.puzzle.source": "An unmarked source",
  "rd.puzzle.source.ask":
    "The label has come off this source. Find its half-life from how the count rate falls.",
  "rd.puzzle.source.label": "Half-life, T",
  "rd.puzzle.source.hint.curve":
    "Start the count and let it run. Then drag along the graph to read the count rate at any time.",
  "rd.puzzle.source.hint.half":
    "Read the rate early on, and find when it has fallen to half of that. The time between is the half-life.",
  "rd.puzzle.source.hint.all":
    "It is better to wait until it has fallen to a quarter: that takes two half-lives, and the wandering matters less.",
  "rd.puzzle.source.why":
    "It is {h} s. Every kind of nucleus has its own half-life, and nothing changes it, so it tells you what the source is.",

  "rd.why":
    "Inside some nuclei the forces are not quite in balance, and sooner or later one breaks up and throws something out. It does not grow old: a nucleus that has lasted an hour is as likely to go in the next second as a new one. So the number that decay each second is a fixed share of those that are left, A = λN, and the number left halves again and again: N = N₀ ½^(t/T). λ is the chance in each second, and T = 0.693 ÷ λ is the half-life. Half-lives run from less than a millionth of a second to longer than the age of the universe. Because nothing changes them they are used as clocks: the carbon-14 in old wood, which halves in 5700 years, tells when the tree was cut down. Real sources are handled with tongs, kept in lead, and never pointed at anyone.",
} as const;

addMessages(words);
