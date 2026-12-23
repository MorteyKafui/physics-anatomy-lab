// A trolley on a ramp: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.trolley-on-a-ramp.apparatus.title": "The ramp, the trolley and the motion sensor",
  "sim.tour.trolley-on-a-ramp.apparatus.text":
    "A trolley stands on a sloping ramp. Drag it to where it should start, then let it go. The black box at the top is a motion sensor: it follows the trolley and draws the graphs.",
  "sim.tour.trolley-on-a-ramp.change.title": "Slope, push, load and friction",
  "sim.tour.trolley-on-a-ramp.change.text":
    "Tilt the ramp, push the trolley up it, load it with brass, or let a felt pad rub on the ramp.",
  "sim.tour.trolley-on-a-ramp.see.title": "See the motion",
  "sim.tour.trolley-on-a-ramp.see.text":
    "Show arrows for its velocity and its acceleration, and a letter on each part. The dots, under the stage, mark where it was every tenth of a second.",
  "sim.tour.trolley-on-a-ramp.time.title": "Slow it down",
  "sim.tour.trolley-on-a-ramp.time.text":
    "Watch it slowly, pause it, or step it on a twentieth of a second at a time.",
  "sim.tour.trolley-on-a-ramp.graph.title": "Graphs that draw as it rolls",
  "sim.tour.trolley-on-a-ramp.graph.text":
    "Choose distance, velocity, acceleration or energy. The last two graphs compare whole runs: press Record this after each one.",

  "tr.name": "Trolley on a ramp",
  "tr.on": "with a motion sensor",
  "tr.question": "How does a trolley gather speed on a slope?",
  "tr.lead":
    "On a slope, part of the trolley's weight pulls it down the ramp, all the time and by the same amount. So it does not just move: it gains the same speed every second.",
  "tr.watch": "m/s² down the ramp",
  "tr.release": "Let it go",
  "tr.hold": "Put it back",
  "tr.said.release": "The trolley is let go.",
  "tr.said.bottom": "It reached the bottom after {t} s, going at {v} m/s.",
  "tr.said.top": "It hit the stop at the top after {t} s. Push it less, or start it lower down.",
  "tr.said.stopped": "Friction holds it. It is standing still on the slope.",
  "tr.part.trolley": "Trolley, 500 g, on four wheels",
  "tr.part.ramp": "Ramp, 2 m long, with a scale in cm",
  "tr.part.sensor": "Motion sensor",
  "tr.part.stand": "Stand and clamp",
  "tr.slope": "Slope of the ramp, θ",
  "tr.push": "Push up the ramp",
  "tr.push.up": "Its speed up the ramp as you let go",
  "tr.push.none": "No push: it starts from rest",
  "tr.start": "Where it starts, from the sensor",
  "tr.load": "Load on the trolley",
  "tr.pad": "What touches the ramp",
  "tr.pad.wheels": "Wheels",
  "tr.pad.felt": "Wheels and felt",
  "tr.unit.degName": "degrees",
  "tr.unit.v": "m/s",
  "tr.unit.vName": "metres per second",
  "tr.unit.cm": "cm",
  "tr.unit.cmName": "centimetres",
  "tr.unit.g": "g",
  "tr.unit.gName": "grams",
  "tr.unit.a": "m/s²",
  "tr.tool.marks": "Dots",
  "tr.tool.marks.does":
    "Leaves a dot every tenth of a second, as a ticker tape does: further apart means faster.",
  "tr.layer.arrows": "Velocity (green) and acceleration (yellow)",
  "tr.layer.labels": "Labels on the parts",
  "tr.track.distance": "Distance",
  "tr.track.distance.title": "Distance from the sensor",
  "tr.track.distance.y": "Distance (m)",
  "tr.track.distance.label":
    "Distance from the sensor against time. It starts at {cm} cm and the run lasts {t} s",
  "tr.track.velocity": "Velocity",
  "tr.track.velocity.title": "Velocity down the ramp",
  "tr.track.velocity.y": "Velocity (m/s)",
  "tr.track.velocity.label":
    "Velocity down the ramp against time. It starts at {from} m/s up the ramp and ends at {to} m/s",
  "tr.track.acceleration": "Acceleration",
  "tr.track.acceleration.title": "Acceleration down the ramp",
  "tr.track.acceleration.y": "Acceleration (m/s²)",
  "tr.track.acceleration.label":
    "Acceleration down the ramp against time. Rolling down it is {a} metres per second squared",
  "tr.track.energy": "Energy",
  "tr.track.energy.title": "Its energy",
  "tr.track.energy.y": "Energy (J)",
  "tr.track.moving": "Moving",
  "tr.track.stored": "Stored by height",
  "tr.track.total": "Together",
  "tr.track.energy.label":
    "Energy against time. It starts with {e} joules and friction takes {lost} of them",
  "tr.read.a": "Acceleration, rolling down",
  "tr.read.formula": "By the formula, g sin θ",
  "tr.read.slowing": "Acceleration, going up",
  "tr.read.time": "Time for the run",
  "tr.read.last": "Speed as it stops at the end",
  "tr.read.lost": "Energy friction takes",
  "tr.read.notPushed": "it is not pushed up",
  "tr.graph.name": "Slope",
  "tr.graph.title": "Acceleration against the slope",
  "tr.graph.x": "sin θ",
  "tr.graph.y": "Acceleration (m/s²)",
  "tr.graph.caption": "A straight line, nearly as steep as g",
  "tr.graph.label": "Acceleration against the sine of the slope. At {x} it is {y}",
  "tr.square.name": "v² and distance",
  "tr.square.title": "Speed squared against distance, from rest",
  "tr.square.x": "Distance rolled, s (m)",
  "tr.square.y": "Speed squared, v² (m²/s²)",
  "tr.square.caption": "v² = 2as: a straight line, twice as steep as the acceleration",
  "tr.square.label": "Speed squared against distance rolled from rest. After {x} m it is {y}",
  "tr.try.steeper": "Tilt the ramp until the trolley's acceleration is at least twice what it was.",
  "tr.try.steeper.why":
    "From {d0}° to {d1}°, and from {a0} to {a1} m/s². A steeper ramp puts more of the weight along the slope: the share is sin θ.",
  "tr.try.heavier": "Put at least 500 g on the trolley. Guess first: will it gather speed faster?",
  "tr.try.heavier.why":
    "It hardly changes: {a0} then {a1} m/s². Twice the mass has twice the pull down the slope, and is twice as hard to get moving.",
  "tr.try.return":
    "Start it lower down and push it up the ramp, so that it slows, stops and rolls back without hitting the top.",
  "tr.try.return.why":
    "At the top of its climb, after {t} s, it stands still for an instant. Look at the velocity graph: one straight line, right through zero. The pull down the slope never stopped.",
  "tr.try.stays":
    "Let the felt rub, and find a slope of 7° or more on which the trolley stays put.",
  "tr.try.stays.why":
    "At {deg}° friction still matches the pull down the slope. Tilt it a little more and the trolley slips, and then felt rubs less than it held. The angle where it slips tells you how good the grip is.",
  "tr.walk.lead":
    "g sin θ is for something that slides with nothing in its way. A trolley's wheels have to be set turning as well as moving. Here the trolley keeps its mass, but more and more of it is wheel.",
  "tr.walk.label": "How much of the trolley is wheel",
  "tr.walk.unitName": "percent of its mass",
  "tr.walk.formula": "Acceleration by the formula, g sin θ",
  "tr.walk.full": "What the trolley does",
  "tr.walk.step": "0.05 m/s², the least the sensor can tell apart",
  "tr.walk.steps": "steps of the sensor",
  "tr.walk.wheels": "The wheels have to be turned",
  "tr.walk.wheels.words":
    "Some of the pull goes into spinning them. That takes {by} m/s² from the acceleration.",
  "tr.walk.rubbing": "Something always rubs",
  "tr.walk.rubbing.words": "Friction takes {by} m/s² from the acceleration.",
  "tr.walk.try":
    "Open Where the model breaks, and make the wheels heavier until g sin θ is wrong by a step of the sensor.",
  "tr.walk.try.why":
    "The edge is {edge}. A marble or a drum, which is all wheel, gathers speed much more slowly than g sin θ. It is why laboratory trolleys have small, light wheels.",
  "tr.why":
    "The weight mg pulls straight down. On a slope of angle θ, the part of it along the ramp is mg sin θ, and the ramp holds up the rest. With nothing else, the acceleration is g sin θ whatever the mass. It is steady, so velocity against time is a straight line, distance against time is a curve that steepens, and v² = u² + 2as. Friction and the turning wheels take a small share, and friction always acts against the motion.",
  "tr.figure.label":
    "Trolley on a ramp. Left and right arrows move where it starts. Space lets it go, or puts it back.",
  "tr.figure.value": "Starts {cm} centimetres from the sensor",
  "tr.figure.hint": "Drag the trolley to where it should start",
  "tr.readout": "θ = {deg}°, a = {a} m/s²",
} as const;

addMessages(words);
