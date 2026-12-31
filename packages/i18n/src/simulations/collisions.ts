// Collisions on an air track: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.collisions.apparatus.title": "Two gliders on a cushion of air",
  "sim.tour.collisions.apparatus.text":
    "Air blown through the small holes holds the gliders up, so almost nothing rubs. Pull a glider left or right to set how fast it goes, then let them go.",
  "sim.tour.collisions.change.title": "Masses, velocities and bumpers",
  "sim.tour.collisions.change.text":
    "Load each glider with steel, set its velocity, and choose what they meet with: springs, rubber, or velcro that sticks. Or tie them over a squeezed spring and burn the thread. What happens works it all out with your numbers.",
  "sim.tour.collisions.see.title": "See velocity and momentum",
  "sim.tour.collisions.see.text":
    "Show an arrow for each glider's velocity and one for its momentum, the place where the two balance, and a letter on each part. The marks, under the stage, show where each was every fifth of a second.",
  "sim.tour.collisions.time.title": "Slow it down",
  "sim.tour.collisions.time.text":
    "Watch them meet slowly, pause, or step on a twentieth of a second at a time.",
  "sim.tour.collisions.graph.title": "Graphs that draw as they move",
  "sim.tour.collisions.graph.text":
    "Choose momentum, energy, velocity or place. Push looks inside the bump itself. The last two graphs compare whole collisions: press Record this after each one.",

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
  "co.said.apart":
    "The thread burnt and the spring pushed them apart. The left one is {left} and the right one {right}.",
  "co.left": "{v} m/s to the left",
  "co.right": "{v} m/s to the right",
  "co.still": "at rest",
  "co.part.left": "Left glider, 200 g with nothing on it",
  "co.part.right": "Right glider, 200 g with nothing on it",
  "co.part.track": "Air track, 2 m long, with rows of small holes",
  "co.part.blower": "Blower",
  "co.mass.left": "Mass of the left glider",
  "co.mass.right": "Mass of the right glider",
  "co.speed.left": "Velocity of the left glider",
  "co.speed.right": "Velocity of the right glider",
  "co.bumper": "What they meet with",
  "co.bumper.spring": "Springs",
  "co.bumper.rubber": "Rubber",
  "co.bumper.velcro": "Velcro",
  "co.bumper.thread": "Thread",
  "co.bumper.spring.note": "Hoops of spring steel: nearly all the bounce comes back",
  "co.bumper.rubber.note": "Blocks of rubber: half the speed comes back",
  "co.bumper.velcro.note": "Pads that grip as they touch",
  "co.bumper.thread.note": "Tied together over a squeezed spring, until the thread is burnt",
  "co.speed.tied": "Tied at rest. Give one a velocity and they are untied",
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
  "co.layer.centre": "Where the two balance, the centre of mass",
  "co.layer.labels": "Labels on the parts",
  "co.line.left": "Left",
  "co.line.right": "Right",
  "co.line.both": "Together",
  "co.line.centre": "Centre",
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
  "co.track.energy.apart":
    "Kinetic energy against time, for each glider and the two together. They have none until the thread burns, and then {kept} percent of what the spring held",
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
  "co.read.push": "Hardest push on each",
  "co.read.lasts": "They touch for",
  "co.read.fromCoil": "Share of the spring's energy they have",
  "co.push.name": "Push",
  "co.push.title": "The push on each glider while they touch",
  "co.push.x": "Time since they touched (ms)",
  "co.push.y": "Push (N)",
  "co.push.caption": "The area under it is the momentum handed over: {by} kg m/s",
  "co.push.label":
    "Push on each glider against time. It rises to {most} newtons and is over in {ms} thousandths of a second",
  "co.push.none": "Push on each glider against time. They never touch, so there is none",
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
  "co.parting.apart": "They did not close on each other: a spring pushed them",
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
  "co.try.apart":
    "Tie them over the squeezed spring, with different masses. Which one leaves faster?",
  "co.try.apart.why":
    "The left one leaves at {left} m/s and the right one at {right}: the lighter is faster. Each has {p} kg m/s, one each way, so together they still have none. A gun kicks back, and a rocket flies, for the same reason.",

  "co.case": "Kinds of collision",
  "co.case.heavy": "Heavy into light",
  "co.case.light": "Light into heavy",
  "co.case.equal": "Equal masses",
  "co.case.headOn": "Head on",
  "co.case.stick": "They stick",
  "co.case.apart": "Pushed apart",
  "co.happens.heavy": "A heavy one into a lighter one at rest",
  "co.happens.light": "A light one into a heavier one at rest",
  "co.happens.equal": "Two equal ones, one at rest",
  "co.happens.headOn": "Head on, one from each side",
  "co.happens.stick": "They stick together",
  "co.happens.apart": "Pushed apart from rest",
  "co.happens.other": "One catches up with the other",
  "co.happens.missed": "They never meet",
  "co.happens.heavy.why":
    "Both get the same push for the same time, but it changes the light one's velocity more. So the heavy one goes on, a little slower, and the light one shoots ahead.",
  "co.happens.light.why":
    "Both get the same push for the same time, and for the light one it is enough to turn it round. Bouncing back, it has given away more momentum than it came with.",
  "co.happens.equal.why":
    "Equal masses change velocity by equal amounts. With good springs one stops and the other takes all of its motion. With rubber they share it out more evenly.",
  "co.happens.headOn.why":
    "Leftward momentum counts as minus, so the two partly cancel. What is left over is the same after as before, however they bounce.",
  "co.happens.stick.why":
    "They leave with one velocity between them: all the momentum over all the mass. This loses as much moving energy as momentum allows. It goes into the velcro as warmth.",
  "co.happens.apart.why":
    "At rest they have no momentum, and the spring between them cannot give them any: it pushes one as hard as the other, the opposite way. So their momenta are equal and opposite. The energy comes from the spring.",
  "co.happens.other.why":
    "Both were going the same way, and the left one was faster. It pushes the other on, and is held back by just as much.",
  "co.happens.missed.why":
    "The right one keeps ahead, so they never touch. With no push between them, neither changes.",
  "co.formula.before":
    "Momentum before: each mass in kilograms times its velocity, added up. To the left counts as minus. 1 is the left glider, 2 the right.",
  "co.formula.after": "Momentum after, the same way: it comes to the same",
  "co.formula.bounce":
    "How well they bounce: the speed they part at, as a share of the speed they closed at",
  "co.formula.push":
    "The steady push that would do the same in the time they touch: the right one's change of momentum, shared over that time",
  "co.formula.coil": "The energy the two have, which is what the squeezed spring held",
  "co.row.left": "Momentum of the left one",
  "co.row.right": "Momentum of the right one",
  "co.row.both": "Momentum of the two together",
  "co.row.energy": "Moving energy of the two",
  "co.row.same": "the same",
  "co.row.kept": "{kept}% left",
  "co.row.coil": "from the spring",

  "co.puzzle.box": "Weigh a glider without a balance",
  "co.puzzle.box.ask":
    "The right glider's load is under a box. The left one is 400 g. Use a collision to find the mass of the right one, box and all.",
  "co.puzzle.box.label": "Mass of the right glider",
  "co.puzzle.box.hint.speeds":
    "Leave the right one at rest and let them go. Drag along the velocity graph to read the left one's velocity just before and just after, and the right one's after.",
  "co.puzzle.box.hint.swap":
    "What the left one loses, the right one gains: 0.4 kg × (the left one's change of velocity) = m × (the right one's velocity).",
  "co.puzzle.box.hint.all":
    "Take the left one's velocity after from its velocity before (going left counts as minus, so it adds). Multiply by 0.4, and divide by the right one's velocity. That is m in kilograms.",
  "co.puzzle.box.why":
    "The left one lost {lost} kg m/s, and the right one gained it, at {v} m/s. Momentum over velocity is {g} g.",
  "co.puzzle.faster": "Which goes faster?",
  "co.puzzle.faster.ask":
    "Two gliders are tied over a squeezed spring. The left one will be loaded until it is three times as heavy as the right one, and then the thread is burnt. Which leaves faster?",
  "co.puzzle.faster.left": "The heavy left one",
  "co.puzzle.faster.same": "Both the same",
  "co.puzzle.faster.right": "The light right one",
  "co.puzzle.faster.why":
    "The light one leaves three times as fast. The spring gives both the same momentum, one each way. A third of the mass needs three times the speed for that.",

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
    "Velocity of the left glider. Left and right arrows change it. Space lets both gliders go, or puts them back.",
  "co.figure.rightName":
    "Velocity of the right glider. Left and right arrows change it. Space lets both gliders go, or puts them back.",
  "co.figure.hint": "Pull a glider left or right to set its velocity",
  "co.readout": "p = {p0} before, {p1} after",
  "co.readout.missed": "They never meet",
} as const;

addMessages(words);
