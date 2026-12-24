// Doppler effect: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.doppler-effect.apparatus.title": "The siren and the microphone",
  "sim.tour.doppler-effect.apparatus.text":
    "The siren is the source of the sound, and the microphone is the observer. Rings show the sound spreading, and the meter shows the pitch the microphone hears. Let them go, and listen.",
  "sim.tour.doppler-effect.change.title": "Choose who moves",
  "sim.tour.doppler-effect.change.text":
    "Pick a case: the siren coming or going, the microphone coming or going, or both. Its formula and what happens to each quantity are under it. Then change the speeds and the pitch.",
  "sim.tour.doppler-effect.see.title": "Measure the waves",
  "sim.tour.doppler-effect.see.text":
    "Under the stage, show the waves on the ground, or measure the gap between them on each side of the siren.",
  "sim.tour.doppler-effect.time.title": "Slow it down",
  "sim.tour.doppler-effect.time.text":
    "Sound is fast. Slow time down to watch each ring reach the microphone. The pitch you hear stays the true one.",
  "sim.tour.doppler-effect.graph.title": "The pitch as they move",
  "sim.tour.doppler-effect.graph.text":
    "One line is the pitch the microphone hears; the other is the siren's own, which never changes.",

  "dp.name": "Doppler effect",
  "dp.on": "with a moving siren and microphone",
  "dp.question": "Why does the pitch change when something moves?",
  "dp.lead":
    "This is the Doppler effect. A siren that moves squashes or stretches its waves. A listener who moves meets them more or less often. Either way the pitch heard is not the siren's own.",
  "dp.watch.past": "Hz lower once it has gone past",
  "dp.watch.heard": "Hz heard: {by}",
  "dp.against.higher": "{by} Hz higher than the siren's own",
  "dp.against.lower": "{by} Hz lower than the siren's own",
  "dp.against.same": "the same as the siren's own",
  "dp.release": "Let it go",
  "dp.hold": "Put it back",
  "dp.said.release": "Off it goes. Listen to the pitch.",
  "dp.said.past":
    "It went by. The pitch heard fell from {a} Hz to {b} Hz, though the siren stayed at {f} Hz.",
  "dp.said.end": "The microphone heard {a} Hz all the way: {by}.",
  "dp.part.siren": "Siren: the source",
  "dp.part.track": "Test track, 200 m long",
  "dp.part.microphone": "Microphone: the observer",
  "dp.part.meter": "Meter for the pitch it hears, by radio",
  "dp.case": "Who moves?",
  "dp.case.past": "Siren goes past",
  "dp.case.siren-to": "Siren comes closer",
  "dp.case.siren-from": "Siren goes away",
  "dp.case.mic-to": "Microphone comes closer",
  "dp.case.mic-from": "Microphone goes away",
  "dp.case.both-to": "Both come closer",
  "dp.case.both-from": "Both go away",
  "dp.case.chase": "Siren follows the microphone",
  "dp.case.past.title": "The source goes past an observer who stands still",
  "dp.case.siren-to.title": "The source moves toward an observer who stands still",
  "dp.case.siren-from.title": "The source moves away from an observer who stands still",
  "dp.case.mic-to.title": "The observer moves toward a source that stands still",
  "dp.case.mic-from.title": "The observer moves away from a source that stands still",
  "dp.case.both-to.title": "The source and the observer move toward each other",
  "dp.case.both-from.title": "The source and the observer move away from each other",
  "dp.case.chase.title": "The source follows the observer, both going the same way",
  "dp.case.past.formula": "f′ = f × c ÷ (c ∓ vₛ)",
  "dp.case.siren-to.formula": "f′ = f × c ÷ (c − vₛ)",
  "dp.case.siren-from.formula": "f′ = f × c ÷ (c + vₛ)",
  "dp.case.mic-to.formula": "f′ = f × (c + vₒ) ÷ c",
  "dp.case.mic-from.formula": "f′ = f × (c − vₒ) ÷ c",
  "dp.case.both-to.formula": "f′ = f × (c + vₒ) ÷ (c − vₛ)",
  "dp.case.both-from.formula": "f′ = f × (c − vₒ) ÷ (c + vₛ)",
  "dp.case.chase.formula": "f′ = f × (c − vₒ) ÷ (c − vₛ)",
  "dp.case.past.says":
    "The siren's frequency, times the speed of sound, divided by the speed of sound less the siren's speed as it comes, or plus it as it goes.",
  "dp.case.siren-to.says":
    "The siren's frequency, times the speed of sound, divided by the speed of sound less the siren's speed.",
  "dp.case.siren-from.says":
    "The siren's frequency, times the speed of sound, divided by the speed of sound plus the siren's speed.",
  "dp.case.mic-to.says":
    "The siren's frequency, times the speed of sound plus the microphone's speed, divided by the speed of sound.",
  "dp.case.mic-from.says":
    "The siren's frequency, times the speed of sound less the microphone's speed, divided by the speed of sound.",
  "dp.case.both-to.says":
    "The siren's frequency, times the speed of sound plus the microphone's speed, divided by the speed of sound less the siren's.",
  "dp.case.both-from.says":
    "The siren's frequency, times the speed of sound less the microphone's speed, divided by the speed of sound plus the siren's.",
  "dp.case.chase.says":
    "The siren's frequency, times the speed of sound less the microphone's speed, divided by the speed of sound less the siren's.",
  "dp.worked.past": "Coming: {to}. Going: {from}",
  "dp.case.past.why":
    "While it comes, the siren chases its own waves and squashes them, so the pitch is high. Once past, it runs from the waves it sends back and stretches them, so the pitch is low. In between it slides from one to the other.",
  "dp.case.siren-to.why":
    "Between one wave and the next the siren moves closer, so the next one starts nearer to you. The waves are squashed together in the air. They travel no faster than before, but more of them reach you each second.",
  "dp.case.siren-from.why":
    "Between one wave and the next the siren moves back, so the next one starts further from you. The waves are stretched out in the air. They travel no slower than before, but fewer of them reach you each second.",
  "dp.case.mic-to.why":
    "The siren stands still, so the waves in the air are not squashed at all: the wavelength stays the same. But the microphone runs to meet them, so it passes more of them each second.",
  "dp.case.mic-from.why":
    "The waves in the air stay just as long as they were. But the microphone runs away from them, so they catch it up more slowly and it passes fewer of them each second.",
  "dp.case.both-to.why":
    "Two things raise the pitch at once. The siren squashes its waves by moving after them, and the microphone runs to meet them. This gives the highest pitch of all.",
  "dp.case.both-from.why":
    "Two things lower the pitch at once. The siren stretches its waves by moving back from them, and the microphone runs away from them. This gives the lowest pitch of all.",
  "dp.case.chase.why":
    "The two effects work against each other. The siren squashes its waves, which raises the pitch, but the microphone runs away from them, which lowers it. If both go at the same speed the two cancel.",
  "dp.row.wave": "Wavelength in the air, λ",
  "dp.row.sound": "Speed of the sound through the air, c",
  "dp.row.meet": "How fast the waves reach the observer",
  "dp.row.pitch": "Frequency heard, f′",
  "dp.row.past": "{was} → {to} coming, {from} going",
  "dp.row.change": "{a}, then {b}",
  "dp.longer": "longer",
  "dp.shorter": "shorter",
  "dp.higher": "higher",
  "dp.lower": "lower",
  "dp.faster": "faster",
  "dp.slower": "slower",
  "dp.same": "the same",
  "dp.siren": "Speed of the siren (source), vₛ",
  "dp.mic": "Speed of the microphone (observer), vₒ",
  "dp.speed.note": "{kmh} km/h",
  "dp.still": "It stands still in this case, so this is not used",
  "dp.pitch": "Siren's own frequency, f",
  "dp.aside": "Microphone's distance from the track",
  "dp.aside.past": "The closer it is, the more sudden the drop",
  "dp.aside.on": "Both are on the track in this case, so this is not used",
  "dp.unit.v": "m/s",
  "dp.unit.vName": "metres per second",
  "dp.unit.hzName": "hertz",
  "dp.unit.m": "m",
  "dp.unit.mName": "metres",
  "dp.tool.waves": "Waves",
  "dp.tool.waves.does":
    "Draws the sound spreading over the ground: one ring for every {n} waves, each round the place it left the siren.",
  "dp.tool.gaps": "Measure the gaps",
  "dp.tool.gaps.does": "Measures from ring to ring, on each side of the siren.",
  "dp.layer.labels": "Labels on the parts",
  "dp.read.own": "Siren's own frequency, f",
  "dp.read.heard": "Frequency heard, f′",
  "dp.read.coming": "Frequency heard as it comes, f′",
  "dp.read.gone": "Frequency heard once it has gone past",
  "dp.read.still": "Wavelength if the siren stood still, c ÷ f",
  "dp.read.wave": "Wavelength that reaches the microphone, (c ∓ vₛ) ÷ f",
  "dp.read.sound": "Speed of sound at 20 °C, c",
  "dp.read.meet": "Speed the waves reach the microphone, c ± vₒ",
  "dp.track.name": "Pitch heard",
  "dp.track.title": "The pitch heard as they move",
  "dp.track.y": "Frequency (Hz)",
  "dp.track.heard": "Heard",
  "dp.track.own": "Its own",
  "dp.track.label":
    "The frequency the microphone hears against time. It goes from {a} Hz to {b} Hz as the siren passes, while the siren's own stays at {f} Hz",
  "dp.track.steady":
    "The frequency the microphone hears against time. It stays at {a} Hz, while the siren's own is {f} Hz",
  "dp.wave.name": "Wavelength",
  "dp.wave.title": "The wavelength that reaches the microphone",
  "dp.wave.x": "Speed of the siren (m/s)",
  "dp.wave.y": "Wavelength (cm)",
  "dp.wave.down": "The faster it comes, the shorter the waves: nothing at the speed of sound",
  "dp.wave.up": "The faster it goes away, the longer the waves",
  "dp.wave.flat": "The siren stands still, so the waves keep their length",
  "dp.wave.label":
    "The wavelength that reaches the microphone against the siren's speed, a straight line. At {x} m/s it is {y} cm",
  "dp.rise.name": "Frequency",
  "dp.rise.title": "How many times its own frequency is heard",
  "dp.rise.x": "Speed of the siren, or of the microphone if only it moves (m/s)",
  "dp.rise.y": "Heard ÷ its own",
  "dp.rise.climbs": "It climbs faster and faster as the siren nears the speed of sound",
  "dp.rise.falls": "It falls more and more gently, and never reaches nothing",
  "dp.rise.straight": "With only the microphone moving, it is a straight line",
  "dp.rise.label":
    "The frequency heard, over the siren's own, against speed. At {x} m/s it is {y} times",
  "dp.try.octave":
    "Let the siren go past and listen to the pitch drop. Then find the speed that makes it drop by a whole octave: from coming to going, to half.",
  "dp.try.octave.why":
    "At {v} m/s it goes from {a} Hz to {b} Hz: the same note, one octave down. That takes a third of the speed of sound, whatever note the siren makes.",
  "dp.try.both": "Keep the speeds as they are. Which case gives the highest pitch of all?",
  "dp.try.both.why":
    "{a} Hz, with both coming closer. The siren squashes the waves and the microphone runs to meet them, so both effects raise the pitch.",
  "dp.try.swap":
    "Let the siren come closer at 100 m/s or more. Then let the microphone come closer at that same speed instead. Do you hear the same pitch?",
  "dp.try.swap.why":
    "No: {siren} Hz when the siren moves, but {mic} Hz when the microphone does. They close up just as fast, but a moving siren changes the waves in the air, and a moving microphone does not. Sound has a speed through the air, so it matters which one moves through it.",
  "dp.try.same":
    "Make both the siren and the microphone move, and still hear the siren's own pitch.",
  "dp.try.same.why":
    "Both go the same way at {v} m/s, and {f} Hz is heard. The gap between them never changes, so each wave takes as long as the one before. Two people in one car hear its horn as it is.",
  "dp.walk.lead":
    "For slow things there is a simpler rule: the pitch rises by the same share that the siren's speed is of sound's. Scientists use it for cars, and for blood in a vein. It fails when the siren is fast.",
  "dp.walk.label": "How fast the siren comes toward you",
  "dp.walk.formula": "By the simple rule, f × (1 + v/c)",
  "dp.walk.full": "What is heard",
  "dp.walk.step": "the smallest change most people can hear, about {hz} Hz here",
  "dp.walk.steps": "of the smallest changes you can hear",
  "dp.walk.chases": "The siren closes up its own waves",
  "dp.walk.chases.words":
    "Each wave in front is squeezed from {a} cm to {b} cm. The simple rule leaves out part of that, and is {hz} Hz too low.",
  "dp.walk.try":
    "Open Where the model breaks, and speed the siren up until the simple rule gives a note you could tell was wrong.",
  "dp.walk.try.why":
    "The edge is {edge}. An ambulance is about there, so for traffic the simple rule will do. For a jet it is far out, and at the speed of sound the waves pile into one: a sonic boom.",
  "dp.why":
    "A wave spreads from the place where it left the siren, at the speed of sound c, whatever the siren does next. In the time between two waves, 1 ÷ f, the siren moves by vₛ ÷ f. So the waves are shorter by that much on the side it moves to, (c − vₛ) ÷ f, and longer on the other, (c + vₛ) ÷ f. The observer meets waves at c, plus or minus their own speed. The frequency heard is that speed over the wavelength: f′ = f × (c ± vₒ) ÷ (c ∓ vₛ). Use the upper signs for coming closer and the lower ones for going away. Everything goes slower than sound here, and the air is still.",
  "dp.figure.label":
    "A straight track seen from above, with a siren, a microphone, and the siren's sound waves on the ground",
  "dp.figure.siren": "The siren's speed",
  "dp.figure.microphone": "The microphone's speed",
  "dp.figure.place": "The microphone's distance from the track",
  "dp.figure.speed": "{v} metres per second",
  "dp.figure.aside": "{m} metres",
  "dp.figure.gap": "{m} m",
  "dp.figure.hint": "Drag the siren or the microphone to set its speed. Both are drawn large",
  "dp.figure.hint.trap": "Let it go, and read the meter as it comes and once it has gone",
  "dp.puzzle.trap": "Speed trap: how fast was the siren?",
  "dp.puzzle.trap.ask":
    "A siren goes past the microphone, and its speed is not shown. Work it out from the pitches you hear. You may change the siren's own frequency: does it matter?",
  "dp.puzzle.trap.hint.read":
    "Let it go. Read the meter as it comes, and again once it has gone past. The graph keeps both.",
  "dp.puzzle.trap.hint.why":
    "The faster it goes, the further apart the two pitches are. The siren's own frequency raises or lowers both by the same share, so divide the gap between them by their sum, and it cancels.",
  "dp.puzzle.trap.hint.all":
    "Speed = {c} × (high − low) ÷ (high + low), in m/s. {c} m/s is the speed of sound.",
  "dp.puzzle.trap.why":
    "{high} Hz coming and {low} Hz going give {c} × ({high} − {low}) ÷ ({high} + {low}) = {v} m/s. That is {kmh} km/h. A police speed trap works from a change of pitch too, but with radio waves that bounce off the car.",
  "dp.puzzle.nearer": "It gets nearer and nearer: what does the pitch do?",
  "dp.puzzle.nearer.ask":
    "A siren will come straight at the microphone at a steady {v} m/s. As it gets nearer, what will the pitch heard do?",
  "dp.puzzle.nearer.rises": "Rise all the way",
  "dp.puzzle.nearer.steady": "Stay the same",
  "dp.puzzle.nearer.falls": "Fall all the way",
  "dp.puzzle.nearer.why":
    "It is {heard} Hz all the way, higher than the siren's own {f} Hz, but steady. The pitch depends on how fast the siren comes, not on how near it is. What grows is the loudness, and that is easy to mistake for a rising pitch.",
  "dp.readout": "{f} Hz sent, {a} Hz heard",
  "dp.readout.past": "{v} m/s: {a} Hz, then {b} Hz",
} as const;

addMessages(words);
