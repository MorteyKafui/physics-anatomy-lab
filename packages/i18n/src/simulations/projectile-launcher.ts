// The projectile launcher: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.projectile-launcher.apparatus.title": "The launcher and its track",
  "sim.tour.projectile-launcher.apparatus.text":
    "A spring launcher on a stand fires a ball along the bench. Drag up or down to aim it, or use the arrow keys, and press Enter to launch. The tape reads centimetres from under its mouth.",
  "sim.tour.projectile-launcher.change.title": "Aim, speed, ball and air",
  "sim.tour.projectile-launcher.change.text":
    "Change the angle, how fast the ball leaves, how high the launcher stands, and the ball itself. You can even take the air away.",
  "sim.tour.projectile-launcher.see.title": "See the two speeds",
  "sim.tour.projectile-launcher.see.text":
    "Arrows show how fast the ball moves along and up. You can also show its path, the path it would take with no air, and a letter on each part.",
  "sim.tour.projectile-launcher.time.title": "Slow the flight down",
  "sim.tour.projectile-launcher.time.text":
    "The flight takes under a second, so it opens 4 times slower. Pause it, step it on, or watch it in real time.",
  "sim.tour.projectile-launcher.graph.title": "The graph draws the flight",
  "sim.tour.projectile-launcher.graph.text":
    "The lines are drawn while the ball flies: its height, its distance, or its two speeds. Record this keeps a flight behind the next. The last graph shows where it lands for every angle.",

  "pl.name": "Projectile launcher",
  "pl.on": "on a bench with a tape",
  "pl.question": "Which angle throws a ball furthest?",
  "pl.lead":
    "Once it leaves, nothing pushes the ball along: it keeps moving forwards while gravity turns its upward speed into a fall. The two happen at once, and do not affect each other.",
  "pl.watch": "m to where it lands",
  "pl.launch": "Launch",
  "pl.load": "Load it again",
  "pl.said.launch": "Launched.",
  "pl.said.land": "It landed {m} m away after {t} s.",
  "pl.part.launcher": "Spring launcher and its protractor",
  "pl.part.stand": "Stand, with a clamp that slides up and down",
  "pl.part.track": "Landing paper, and a tape in centimetres",
  "pl.angle": "Angle above level, θ",
  "pl.speed": "Speed as it leaves, u",
  "pl.ball": "Ball",
  "pl.ball.steel": "Steel",
  "pl.ball.light": "Table tennis",
  "pl.ball.note": "{g} g, {mm} mm across",
  "pl.air": "Air in the room",
  "pl.air.yes": "Air",
  "pl.air.no": "No air",
  "pl.height": "Mouth above the bench, h",
  "pl.unit.deg": "°",
  "pl.unit.degName": "degrees",
  "pl.unit.ms": "m/s",
  "pl.unit.msName": "metres per second",
  "pl.unit.cm": "cm",
  "pl.unit.cmName": "centimetres",
  "pl.unit.m": "m",
  "pl.layer.path": "The ball's path",
  "pl.layer.arrows": "Its speed along and up",
  "pl.layer.noAir": "The path with no air",
  "pl.layer.labels": "Labels on the parts",
  "pl.track.height": "Height",
  "pl.track.height.title": "How high the ball is",
  "pl.track.height.y": "Height (m)",
  "pl.track.height.label": "Height against time. The ball rises to {top} m and lands after {t} s",
  "pl.track.distance": "Distance",
  "pl.track.distance.title": "How far along the ball is",
  "pl.track.distance.y": "Distance (m)",
  "pl.track.distance.label":
    "Distance against time. The ball moves along until it lands {m} m away",
  "pl.track.speeds": "Speeds",
  "pl.track.speeds.title": "Its speed along, and its speed up",
  "pl.track.speeds.y": "Speed (m/s)",
  "pl.track.along": "Along",
  "pl.track.up": "Up",
  "pl.track.speeds.label":
    "Speeds against time. Along, it starts at {along} m/s, and only the air changes it; up, it starts at {up} m/s and falls all the way",
  "pl.read.range": "Where it lands",
  "pl.read.time": "Time in the air",
  "pl.read.top": "Highest point",
  "pl.read.along": "Speed along at the start, u cos θ",
  "pl.read.up": "Speed up at the start, u sin θ",
  "pl.read.landing": "Speed as it lands",
  "pl.read.short": "Short of the no-air path by",
  "pl.graph.name": "Every angle",
  "pl.graph.title": "Where it lands for every angle",
  "pl.graph.x": "Angle, θ (°)",
  "pl.graph.y": "Lands at (m)",
  "pl.graph.caption": "The top of the hill is the best angle",
  "pl.graph.label": "Landing distance against angle. At {x}° the ball lands {y} m away",
  "pl.try.far": "Find the angle that sends the ball furthest.",
  "pl.try.far.why":
    "At {angle}° it lands {m} m away. Level with the bench the best would be 45°. The ball starts above it, so it has extra time to fall, and a slightly flatter launch uses that time better.",
  "pl.try.pair": "Two different angles can reach the same place. Find a pair at least 10° apart.",
  "pl.try.pair.why":
    "{a}° and {b}° both reach {m} m. The low one is fast along but soon down; the high one is slow along but stays up longer.",
  "pl.try.level":
    "Launch it level, at 0°. Then make it leave at least 1 m/s faster. Which is in the air longer?",
  "pl.try.level.why":
    "Neither: {a} s and {b} s. Both start with no upward speed, so they fall from the same height in the same time. The faster one just gets further.",
  "pl.try.light": "Launch the table tennis ball so that the air costs it at least 5 cm.",
  "pl.try.light.why":
    "It lands {light} cm short of the no-air path. The steel ball would lose only {steel} cm: the air pushes on both, but the light ball has far less mass to carry it through.",
  "pl.walk.lead":
    "The school parabola leaves the air out. The air's push grows with the square of the speed, so a faster ball loses much more.",
  "pl.walk.label": "How fast the ball leaves, u",
  "pl.walk.formula": "Lands at, by the parabola",
  "pl.walk.full": "Where it really lands",
  "pl.walk.step": "one 1 cm mark on the tape",
  "pl.walk.steps": "marks on the tape",
  "pl.walk.drag": "The air pushes back",
  "pl.walk.drag.words": "Drag takes {cm} cm off the distance.",
  "pl.walk.lift": "The air holds the ball up a little",
  "pl.walk.lift.words":
    "The ball pushes air aside, as a boat does water. That alone changes the distance by {cm} cm.",
  "pl.walk.try":
    "Open Where the model breaks, and launch it faster until the parabola misses by a mark on the tape.",
  "pl.walk.try.why":
    "The edge is {edge} for this ball and angle. A kicked football is far past it.",
  "pl.why":
    "Split the launch speed u into a part along, u cos θ, and a part up, u sin θ. Gravity changes only the part up, by 9.8 m/s every second. So the ball goes along x = u cos θ × t while its height goes y = h + u sin θ × t − ½gt², and the path is a parabola. The air pushes back on both parts, more the faster the ball goes. A heavy steel ball barely notices; a table tennis ball does.",
  "pl.figure.label":
    "Projectile launcher. Up and down arrows aim it. Enter launches the ball or loads it again.",
  "pl.figure.value": "Aimed {angle} degrees above level",
  "pl.figure.hint": "Drag up or down to aim",
  "pl.readout": "θ = {angle}°, lands at {m} m",
} as const;

addMessages(words);
