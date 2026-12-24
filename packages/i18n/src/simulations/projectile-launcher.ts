// The projectile launcher: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.projectile-launcher.apparatus.title": "The launcher and its track",
  "sim.tour.projectile-launcher.apparatus.text":
    "A spring launcher on a stand fires a ball along the bench. Drag up or down to aim it, or use the arrow keys, and press Enter to launch. The tape reads centimetres from under its mouth.",
  "sim.tour.projectile-launcher.change.title": "Aim, speed, ball, target and place",
  "sim.tour.projectile-launcher.change.text":
    "Change the angle, how fast the ball leaves, how high the launcher stands, and the ball itself. Hang up a target, go to the Moon, or take the air away. What happens works it all out with your numbers.",
  "sim.tour.projectile-launcher.see.title": "See speeds, forces and numbers",
  "sim.tour.projectile-launcher.see.text":
    "Arrows show how fast the ball moves along and up. You can also show what pushes it, its time, distance and height, the path it would take with no air, and a letter on each part.",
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
  "pl.watch.met": "s until it hits the target",
  "pl.launch": "Launch",
  "pl.load": "Load it again",
  "pl.said.launch": "Launched.",
  "pl.said.land": "It landed {m} m away after {t} s.",
  "pl.said.met": "It hit the target after {t} s, {cm} cm above the bench.",
  "pl.said.missed": "It missed the target, and landed {m} m away after {t} s.",
  "pl.says.time": "{t} s",
  "pl.says.along": "{m} m along",
  "pl.says.up": "{m} m up",
  "pl.part.launcher": "Spring launcher and its protractor",
  "pl.part.stand": "Stand, with a clamp that slides up and down",
  "pl.part.track": "Landing paper, and a tape in centimetres",
  "pl.part.hanger": "Target, held up by an electromagnet",
  "pl.angle": "Angle above level, θ",
  "pl.speed": "Speed as it leaves, u",
  "pl.speed.note": "The spring can give it up to {u} m/s",
  "pl.speed.most": "At most {u} m/s here, or it would fly off the bench",
  "pl.ball": "Ball",
  "pl.ball.steel": "Steel",
  "pl.ball.light": "Table tennis",
  "pl.ball.note": "{g} g, {mm} mm across",
  "pl.air": "Air in the room",
  "pl.air.yes": "Air",
  "pl.air.no": "No air",
  "pl.height": "Mouth above the bench, h",
  "pl.target": "A target",
  "pl.target.none": "None",
  "pl.target.drop": "Drops",
  "pl.target.still": "Hangs still",
  "pl.target.none.note": "Nothing hangs over the bench",
  "pl.target.drop.note": "The magnet lets it go at the moment the ball leaves",
  "pl.target.still.note":
    "The magnet holds on to it. Only a fast ball, aimed over it, can reach it",
  "pl.place": "Where the bench is",
  "pl.place.earth": "Earth",
  "pl.place.moon": "Moon",
  "pl.place.mars": "Mars",
  "pl.place.note": "Gravity g = {g} m/s²",
  "pl.place.air": "Gravity g = {g} m/s². The room has brought its own air",
  "pl.unit.deg": "°",
  "pl.unit.degName": "degrees",
  "pl.unit.ms": "m/s",
  "pl.unit.msName": "metres per second",
  "pl.unit.cm": "cm",
  "pl.unit.cmName": "centimetres",
  "pl.unit.m": "m",
  "pl.layer.path": "The ball's path",
  "pl.layer.arrows": "Its speed along and up",
  "pl.layer.earlier": "Your last launches",
  "pl.layer.forces": "What pushes it: its weight and the air",
  "pl.layer.acceleration": "Its acceleration, a",
  "pl.layer.numbers": "Its time, distance and height",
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
  "pl.try.drop": "Hang up the target that drops, and aim so that the ball hits it.",
  "pl.try.drop.why":
    "At {angle}° they met after {t} s. That is aimed straight at where the target hung. Both fall by the same amount in the same time, so the ball falls below its aim just as far as the target falls.",

  "pl.case": "How it is aimed",
  "pl.case.level": "Level, 0°",
  "pl.case.low": "Low",
  "pl.case.half": "Half way, 45°",
  "pl.case.steep": "Steep",
  "pl.case.level.title": "Launched level",
  "pl.case.low.title": "Aimed low, under 45°",
  "pl.case.half.title": "Aimed half way, at 45°",
  "pl.case.steep.title": "Aimed steeply, over 45°",
  "pl.case.level.why":
    "It starts with no speed upward, so it falls just as a dropped ball does. How fast it goes along changes where it lands, not when.",
  "pl.case.low.why":
    "Most of its speed is along, so it covers ground quickly, but it is soon down. A steeper angle can reach the same place by staying up longer.",
  "pl.case.half.why":
    "Its speed along and its speed up are equal. From level with the ground this goes furthest. From a launcher above the bench, a little lower goes further.",
  "pl.case.steep.why":
    "Most of its speed is up, so it stays in the air for a long time but moves along slowly. A lower angle can reach the same place by being faster along.",
  "pl.formula.along":
    "The part of its speed that goes along the bench. Gravity never changes this part.",
  "pl.formula.up": "The part of its speed that goes up as it leaves. Gravity takes from this part.",
  "pl.formula.time":
    "How long it is in the air: up until gravity has stopped it rising, and down again past where it started",
  "pl.formula.fall": "How long it takes to fall from the launcher's mouth to the bench",
  "pl.formula.far": "How far it goes: its speed along, for as long as it is in the air",
  "pl.formula.top": "The highest it goes: where it started, and how far its speed up can carry it",
  "pl.row.lands": "Where it lands",
  "pl.row.lands.short": "{cm} cm short of no air",
  "pl.row.along": "Speed along, from start to end",
  "pl.row.landing": "Speed as it lands",

  "pl.puzzle.tray": "Land the ball in the tray",
  "pl.puzzle.tray.ask":
    "A tray of sand, 8 cm across, stands on the paper. Read on the tape how far away its middle is. Work out how to launch the ball into it, then launch once.",
  "pl.puzzle.tray.short": "It landed {cm} cm short.",
  "pl.puzzle.tray.long": "It landed {cm} cm too far.",
  "pl.puzzle.tray.hint.level":
    "Aiming level makes it simple. At 0° the ball falls for t = √(2h ÷ g), however fast it goes. Work that out, with h in metres.",
  "pl.puzzle.tray.hint.speed":
    "In that time it goes x = u × t along the bench. So the speed you need is u = x ÷ t, with x in metres.",
  "pl.puzzle.tray.hint.all":
    "Set the angle to 0° and the mouth to 45 cm. It falls for √(2 × 0.45 ÷ 9.81) = 0.303 s. Divide the distance to the tray in metres by 0.303, and set that speed.",
  "pl.puzzle.tray.why.level":
    "It falls for {t} s, and in that time {u} m/s takes it to the tray at {cm} cm.",
  "pl.puzzle.tray.why":
    "It was in the air for {t} s, going along at {along} m/s, so it landed {m} m away.",
  "pl.puzzle.drop": "Aim at a target that drops",
  "pl.puzzle.drop.ask":
    "The magnet will let the target go at the very moment the ball leaves. Where must you aim to hit it?",
  "pl.puzzle.drop.above": "Above it",
  "pl.puzzle.drop.at": "Straight at it",
  "pl.puzzle.drop.below": "Below it",
  "pl.puzzle.drop.why":
    "Aim straight at it. Without gravity the ball would go straight there. Gravity makes both fall by the same amount in the same time, so they still meet. Try it with Hangs still: the ball goes under.",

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
  "pl.readout.met": "θ = {angle}°, hits at {t} s",
  "pl.readout": "θ = {angle}°, lands at {m} m",
} as const;

addMessages(words);
