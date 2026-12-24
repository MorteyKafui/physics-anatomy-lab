// Moving siren: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.moving-siren.apparatus.title": "The siren and the microphone",
  "sim.tour.moving-siren.apparatus.text":
    "A siren rides along a straight track, sending out rings of sound. A microphone beside the track shows the pitch that reaches it. Let the siren go, and listen.",
  "sim.tour.moving-siren.change.title": "Speed, pitch and place",
  "sim.tour.moving-siren.change.text":
    "Change how fast the siren goes, the note it makes, or how far the microphone stands from the track.",
  "sim.tour.moving-siren.see.title": "Measure the waves",
  "sim.tour.moving-siren.see.text":
    "Under the stage, show the waves on the ground, or measure the gap between them in front of the siren and behind it.",
  "sim.tour.moving-siren.time.title": "Slow it down",
  "sim.tour.moving-siren.time.text":
    "Sound is fast. Slow time down to watch each ring reach the microphone. The pitch you hear stays the true one.",
  "sim.tour.moving-siren.graph.title": "The pitch as it goes by",
  "sim.tour.moving-siren.graph.text":
    "One line is the pitch the microphone hears; the other is the siren's own, which never changes.",

  "dp.name": "Moving siren",
  "dp.on": "past a microphone",
  "dp.question": "Why does a siren drop in pitch as it goes past?",
  "dp.lead":
    "The siren's own note never changes. But it chases the waves it sends ahead, so they bunch up, and runs from the ones behind, so they stretch out. Waves that arrive more often sound higher.",
  "dp.watch": "Hz lower once it has gone past",
  "dp.release": "Let it go",
  "dp.hold": "Take it back",
  "dp.said.release": "The siren is on its way.",
  "dp.said.end":
    "It went by. The pitch heard fell from {a} Hz to {b} Hz, though the siren stayed at {f} Hz.",
  "dp.part.siren": "Siren on a sledge",
  "dp.part.track": "Test track, 200 m long",
  "dp.part.microphone": "Microphone",
  "dp.part.meter": "Meter for the pitch it hears",
  "dp.speed": "Speed of the siren, v",
  "dp.speed.note": "{kmh} km/h",
  "dp.pitch": "Siren's own pitch, f",
  "dp.aside": "Microphone's distance from the track",
  "dp.unit.v": "m/s",
  "dp.unit.vName": "metres per second",
  "dp.unit.hzName": "hertz",
  "dp.unit.m": "m",
  "dp.unit.mName": "metres",
  "dp.tool.waves": "Waves",
  "dp.tool.waves.does":
    "Draws the sound spreading over the ground: one ring for every {n} waves, each round the place it left the siren.",
  "dp.tool.gaps": "Measure the gaps",
  "dp.tool.gaps.does": "Measures from ring to ring, in front of the siren and behind it.",
  "dp.layer.labels": "Labels on the parts",
  "dp.read.ahead": "Pitch straight ahead, f ÷ (1 − v/c)",
  "dp.read.behind": "Pitch straight behind, f ÷ (1 + v/c)",
  "dp.read.shorter": "Wavelength ahead, (c − v) ÷ f",
  "dp.read.longer": "Wavelength behind, (c + v) ÷ f",
  "dp.read.sound": "Speed of sound at 20 °C, c",
  "dp.read.share": "Siren's speed, as a share of sound's",
  "dp.track.name": "Pitch heard",
  "dp.track.title": "The pitch as it goes by",
  "dp.track.y": "Pitch (Hz)",
  "dp.track.heard": "Heard",
  "dp.track.own": "Its own",
  "dp.track.label":
    "The pitch the microphone hears against time. It goes from {a} Hz to {b} Hz as the siren passes, while the siren's own stays at {f} Hz",
  "dp.wave.name": "Waves in front",
  "dp.wave.title": "Wavelength in front of the siren",
  "dp.wave.x": "Speed of the siren (m/s)",
  "dp.wave.y": "Wavelength ahead (cm)",
  "dp.wave.caption": "At the speed of sound it would reach nothing: every wave in one place",
  "dp.wave.label":
    "The wavelength in front of the siren against its speed, a straight line down to nothing at the speed of sound. At {x} m/s it is {y} cm",
  "dp.rise.name": "Pitch in front",
  "dp.rise.title": "How many times higher it sounds in front",
  "dp.rise.y": "Heard ÷ its own",
  "dp.rise.caption": "It climbs faster and faster near the speed of sound",
  "dp.rise.label":
    "The pitch heard in front of the siren, over its own, against its speed. At {x} m/s it is {y} times",
  "dp.try.faster":
    "Let the siren go and listen to the pitch drop. Then make the drop at least twice as big without changing the siren's own note.",
  "dp.try.faster.why":
    "From {v0} m/s to {v1} m/s, the drop grew from {d0} Hz to {d1} Hz. The faster it chases its own waves, the closer they are in front and the wider apart behind.",
  "dp.try.aside":
    "Move the microphone at least 30 m further from the track, and let the siren go again. What has changed?",
  "dp.try.aside.why":
    "The drop comes more gradually at {m1} m than at {m0} m. What counts is how fast the siren is coming toward you, and from far off that changes slowly. At the moment of passing it is doing neither.",
  "dp.try.octave":
    "Make the pitch fall by a whole octave as it goes past: from straight ahead to straight behind, to half.",
  "dp.try.octave.why":
    "At {v} m/s it goes from {a} Hz to {b} Hz: the same note, one octave down. That takes a third of the speed of sound, whatever note the siren makes.",
  "dp.try.double":
    "Find the speed at which the siren sounds twice as high as its own note while it is coming.",
  "dp.try.double.why":
    "{v} m/s is {share}% of the speed of sound. By the time the next wave leaves, the siren has caught up half the way, so the waves in front are half as long. Behind it the pitch is {behind} of its own, not half: the two sides do not match.",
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
    "A wave spreads from the place where it left the siren, at the speed of sound c, whatever the siren does next. In the time between two waves the siren moves on by v ÷ f, so the waves ahead are shorter by that much: (c − v) ÷ f instead of c ÷ f. They still travel at c, so they arrive more often: f ÷ (1 − v/c). Behind, they are longer and arrive less often: f ÷ (1 + v/c). This is the Doppler effect.",
  "dp.figure.label":
    "A siren on a straight track that goes past a microphone, seen from above, with its waves on the ground",
  "dp.figure.siren": "The siren's speed",
  "dp.figure.microphone": "The microphone's distance from the track",
  "dp.figure.speed": "{v} metres per second",
  "dp.figure.aside": "{m} metres",
  "dp.figure.gap": "{m} m",
  "dp.figure.hint": "Drag the siren to set its speed, or move the microphone. Both are drawn large",
  "dp.readout": "{f} Hz at {v} m/s, {m} m away",
} as const;

addMessages(words);
