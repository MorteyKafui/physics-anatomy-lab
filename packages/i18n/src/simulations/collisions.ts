// Collisions on an air track: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.collisions.apparatus.title": "Two gliders on a cushion of air",
  "sim.tour.collisions.apparatus.text":
    "Air blown through the small holes holds the gliders up, so almost nothing rubs. Pull a glider left or right to set how fast it goes, then let them go.",
  "sim.tour.collisions.change.title": "Masses, speeds and bumpers",
  "sim.tour.collisions.change.text":
    "Load each glider with steel, set its speed, and choose what they meet with: springs, rubber, or velcro that sticks.",
  "sim.tour.collisions.see.title": "See speed and momentum",
  "sim.tour.collisions.see.text":
    "Show an arrow for each glider's velocity and one for its momentum, and a letter on each part. The marks, under the stage, show where each was every fifth of a second.",
  "sim.tour.collisions.time.title": "Slow it down",
  "sim.tour.collisions.time.text":
    "Watch them meet slowly, pause, or step on a twentieth of a second at a time.",
  "sim.tour.collisions.graph.title": "Graphs that draw as they move",
  "sim.tour.collisions.graph.text":
    "Choose momentum, energy, velocity or place. The last two graphs compare whole collisions: press Record this after each one.",

  "co.name": "Collisions on an air track",
  "co.on": "with two gliders",
  "co.question": "What stays the same when two things collide?",
  "co.lead":
    "As they meet, each glider pushes the other just as hard, the opposite way. So whatever momentum one loses, the other gains, and the two together have as much after as before.",
  "co.watch": "kg m/s, the two together",
  "co.release": "Let them go",
  "co.hold": "Put them back",
  "co.said.release": "The gliders are let go.",
  "co.said.bounced":
    "They bounced. The left one is {left} and the right one {right}. {kept}% of their moving energy is left.",
  "co.said.back":
    "The left one bounced back: it is {left}, and the right one {right}. {kept}% of their moving energy is left.",
  "co.said.stuck":
    "They stuck, and go on together, {left}. {kept}% of their moving energy is left.",
  "co.said.stopped": "They stuck, and stopped almost dead.",
  "co.said.missed":
    "They never met: the right one kept ahead. Slow it down, or send it to the left.",
  "co.left": "{v} m/s to the left",
  "co.right": "{v} m/s to the right",
  "co.still": "at rest",
  "co.part.left": "Left glider, 200 g with nothing on it",
  "co.part.right": "Right glider, 200 g with nothing on it",
  "co.part.track": "Air track, 2 m long, with rows of small holes",
  "co.part.blower": "Blower",
  "co.mass.left": "Mass of the left glider",
  "co.mass.right": "Mass of the right glider",
  "co.speed.left": "Speed of the left glider",
  "co.speed.right": "Velocity of the right glider",
  "co.bumper": "What they meet with",
  "co.bumper.spring": "Springs",
  "co.bumper.rubber": "Rubber",
  "co.bumper.velcro": "Velcro",
  "co.unit.g": "g",
  "co.unit.gName": "grams",
  "co.unit.v": "m/s",
  "co.unit.vName": "metres per second",
  "co.unit.p": "kg m/s",
  "co.tool.marks": "Marks",
  "co.tool.marks.does":
    "Marks where each glider was every fifth of a second: further apart means faster.",
  "co.layer.speeds": "Velocity (green)",
  "co.layer.momenta": "Momentum (yellow)",
  "co.layer.labels": "Labels on the parts",
  "co.line.left": "Left",
  "co.line.right": "Right",
  "co.line.both": "Together",
  "co.track.momentum": "Momentum",
  "co.track.momentum.title": "Momentum, to the right",
  "co.track.momentum.y": "Momentum (kg m/s)",
  "co.track.momentum.label":
    "Momentum against time, for each glider and the two together. Together they have {p0} kilogram metres per second before they meet and {p1} after",
  "co.track.energy": "Energy",
  "co.track.energy.title": "Energy of moving",
  "co.track.energy.y": "Kinetic energy (J)",
  "co.track.energy.label":
    "Kinetic energy against time, for each glider and the two together. {kept} percent of it is left after they meet",
  "co.track.velocity": "Velocity",
  "co.track.velocity.title": "Velocity, to the right",
  "co.track.velocity.y": "Velocity (m/s)",
  "co.track.velocity.label":
    "Velocity against time, for each glider. After they meet the left one is {left} and the right one {right}",
  "co.track.place": "Place",
  "co.track.place.title": "Place along the track",
  "co.track.place.y": "Place (m)",
  "co.track.place.label": "Place against time, for each glider. They meet after {t} seconds",
  "co.track.place.never": "Place against time, for each glider. They never meet",
  "co.read.meet": "Do they meet?",
  "co.read.missed": "No: the right one keeps ahead",
  "co.read.left": "Left glider, after they meet",
  "co.read.right": "Right glider, after they meet",
  "co.read.p0": "Momentum together, before",
  "co.read.p1": "Momentum together, after",
  "co.read.e0": "Moving energy together, before",
  "co.read.e1": "Moving energy together, after",
  "co.read.kept": "Moving energy that is left",
  "co.graph.name": "Swap",
  "co.graph.title": "What one gains against what the other loses",
  "co.graph.x": "Momentum the left one loses (kg m/s)",
  "co.graph.y": "Momentum the right one gains (kg m/s)",
  "co.graph.caption": "Every collision is on this one line",
  "co.graph.label":
    "Momentum gained by the right glider against momentum lost by the left. The left loses {x} and the right gains {y}",
  "co.parting.name": "Bounce",
  "co.parting.title": "How fast they part against how fast they meet",
  "co.parting.x": "Speed they close at (m/s)",
  "co.parting.y": "Speed they part at (m/s)",
  "co.parting.caption": "These bumpers give back {kept}% of the speed",
  "co.parting.label": "They close at {x} metres per second and part at {y}",
  "co.try.swap":
    "Leave the right glider at rest, and make the left one stop almost dead as it hits, handing over its motion.",
  "co.try.swap.why":
    "With equal masses and springs they swap. The left one arrives at {v0} m/s and keeps only {rest}; the right one leaves at {v1}. The balls of a Newton's cradle do the same.",
  "co.try.back":
    "Leave the right glider at rest, and make the left one bounce back the way it came.",
  "co.try.back.why":
    "Hitting something heavier, it bounces back. Its momentum is now {left} kg m/s, minus for leftwards, and the right one has {right}. Together: {all}, the same as before.",
  "co.try.stick":
    "Make them stick together. Guess first: do they lose momentum, or energy, or both?",
  "co.try.stick.why":
    "Momentum: {p0} kg m/s before and {p1} after. But only {kept}% of the moving energy is left. The rest went into the velcro, as warmth and a little sound.",
  "co.try.stop": "Make them stick and stop dead, though both were moving.",
  "co.try.stop.why":
    "They came with momenta of {left} and {right} kg m/s, equal and opposite, so together they had none. None before, none after. All their moving energy has gone.",
  "co.walk.lead":
    "Momentum together stays the same only if nothing outside pushes the gliders along. On a track that is not quite level, their weight does. Raise the left end and watch.",
  "co.walk.label": "How far the track is out of level, for each metre",
  "co.walk.unitName": "millimetres in each metre",
  "co.walk.formula": "Momentum as they were let go",
  "co.walk.full": "Momentum after they meet",
  "co.walk.step": "0.005 kg m/s, the least that can be told apart",
  "co.walk.steps": "steps that can be told apart",
  "co.walk.slope": "The track slopes",
  "co.walk.slope.words":
    "Their weight pulls them along it. By the time they have met, that adds {by} kg m/s.",
  "co.walk.drag": "The air drags on them",
  "co.walk.drag.words": "The cushion of air holds them back a little, and takes {by} kg m/s.",
  "co.walk.try":
    "Open Where the model breaks, and tilt the track until momentum is no longer the same by a step you could measure.",
  "co.walk.try.why":
    "The edge is {edge}, less than the thickness of a few cards. It is why an air track is levelled first, until a glider left on it stays where it is.",
  "co.why":
    "Momentum is mass times velocity, p = mv, and it has a direction: to the left counts as minus. While the gliders touch, their pushes on each other are equal and opposite and last as long, so m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂ whatever the bumpers are. Kinetic energy, ½mv², is different. Springs give nearly all of it back, which makes the collision nearly elastic. Rubber gives back some, and velcro the least that momentum allows: these are inelastic.",
  "co.figure.label": "Two gliders on an air track",
  "co.figure.leftName":
    "Speed of the left glider. Left and right arrows change it. Space lets both gliders go, or puts them back.",
  "co.figure.rightName":
    "Velocity of the right glider. Left and right arrows change it. Space lets both gliders go, or puts them back.",
  "co.figure.hint": "Pull a glider left or right to set its speed",
  "co.readout": "p = {p0} before, {p1} after",
  "co.readout.missed": "They never meet",
} as const;

addMessages(words);
