// The electron beam: its tour and everything its own screen says. Its card is in ./cards.ts.
import { addMessages } from "../index";

export const words = {
  "sim.tour.electron-beam.apparatus.title": "A beam you can bend",
  "sim.tour.electron-beam.apparatus.text":
    "A gun in the neck of a glass tube with no air in it shoots electrons along a screen that glows where they hit it. Two plates and two coils can push them. Beside the bench is the screen from the front, with the electrons one by one.",
  "sim.tour.electron-beam.change.title": "Three supplies",
  "sim.tour.electron-beam.change.text":
    "One supply is for the gun, one for the plates and one for the coils. Change them here or by their dials. The formulas with your numbers are under them.",
  "sim.tour.electron-beam.see.title": "More to see",
  "sim.tour.electron-beam.see.text":
    "Show or hide the two fields under the stage. Here you can put a letter on each part.",
  "sim.tour.electron-beam.time.title": "Far slower than it is",
  "sim.tour.electron-beam.time.text":
    "An electron crosses the screen in a few thousand-millionths of a second, so they are drawn very much slower. You can pause them.",
  "sim.tour.electron-beam.graph.title": "How far it bends",
  "sim.tour.electron-beam.graph.text":
    "See how far the beam rises with the volts on the plates and with the current in the coils, and how fast the gun sends it.",

  "eb.name": "Electron beam",
  "eb.on": "bent by two fields",
  "eb.question": "How do you weigh something you cannot see?",
  "eb.lead":
    "An electron is far too light for any balance. But push on a beam of them, and how far it bends tells you how heavy they are for their charge. That is how the electron was found.",
  "eb.watch": "× 10⁷ m/s",
  "eb.unit.kv": "kilovolts",
  "eb.unit.a": "amperes",
  "eb.time": "Drawn about a thousand million times slower than it is.",

  "eb.gun": "Gun, V",
  "eb.gun.note": "The electrons leave at {v}, {p}% of the speed of light",
  "eb.plates": "Plates, the upper over the lower",
  "eb.plates.note": "The electric field is {e} kV/m",
  "eb.current": "Current in the coils",
  "eb.current.note": "The magnetic field is {b}",
  "eb.fields.off": "Switch both fields off",
  "eb.fields.on": "Switch the plates on",
  "eb.hint": "Drag a dial on any of the three supplies",

  "eb.tool.fields": "Fields",
  "eb.tool.fields.does": "The electric field in orange and the magnetic one in blue",
  "eb.layer.labels": "Letters on the parts",
  "eb.part.tube": "Glass tube with no air in it, and the gun in its neck",
  "eb.part.screen": "Screen that glows, 10 cm long, between two plates",
  "eb.part.coils": "Two coils, one on each side of the tube",
  "eb.part.gun": "Supply for the gun",
  "eb.part.plates": "Supply for the plates",
  "eb.part.current": "Supply for the coils",
  "eb.figure.label":
    "A glass tube with an electron gun, a glowing screen and two plates in it, between two coils, with three supplies. {is}, and ends {y} from the middle",
  "eb.in.title": "The screen from the front, in centimetres",
  "eb.in.reads": "v = {v}, it ends at {y}",
  "eb.in.reads.hidden": "It ends at {y}",
  "eb.in.electric": "Electric field and push",
  "eb.in.magnetic": "Magnetic, into the page × or out ●",
  "eb.in.square": "10 mm to a square",
  "eb.in.label":
    "The screen from the front. {is}. The electric push is up or down. The magnetic push is always square to the way the electrons go.",

  "eb.formula.speed":
    "The speed the gun gives, V in kV and v in 10⁷ m/s. 3.5176 is 2e ÷ m in those units",
  "eb.formula.electric": "The electric push: the charge, times the field in kV/m",
  "eb.formula.magnetic":
    "The magnetic push: the field in mT, times the charge, times the speed in 10⁶ m/s",
  "eb.row.electric": "The plates push the electrons",
  "eb.row.magnetic": "The coils push them, at first",
  "eb.row.radius": "Circle they would go round, by the coils alone",
  "eb.row.rise": "Where the beam ends, over the middle",
  "eb.way.up": "up",
  "eb.way.down": "down",
  "eb.way.none": "none",
  "eb.is.straight": "The beam goes straight",
  "eb.is.balanced": "The two pushes cancel",
  "eb.is.up": "The beam bends up",
  "eb.is.down": "The beam bends down",
  "eb.is.stopped": "The beam hits a plate",
  "eb.why.straight":
    "Nothing pushes on the electrons once they have left the gun, so they go straight on at the same speed.",
  "eb.why.electric":
    "The electric push is the same all the way, straight up or down. So the beam bends as a ball does that is thrown under gravity: it is a parabola.",
  "eb.why.magnetic":
    "The magnetic push is always square to the way the electrons go. It turns them and never speeds them up, so they go round part of a circle.",
  "eb.why.both":
    "Both push at once. The electric push does not care how fast the electrons are. The magnetic push is greater for faster ones.",
  "eb.why.balanced":
    "The two pushes are equal and opposite, so the beam goes straight. That can only be at one speed, E ÷ B, so it tells you how fast the electrons are.",

  "eb.read.speed": "Speed, v",
  "eb.read.electric": "Electric field, E",
  "eb.read.magnetic": "Magnetic field, B",
  "eb.read.radius": "Radius of the circle, mv ÷ Be",
  "eb.read.straight": "Speed that goes straight, E ÷ B",
  "eb.read.straight.none": "needs two pushes the opposite way",
  "eb.read.balance": "Volts on the plates that would cancel the coils",
  "eb.read.rise": "Where the beam ends",
  "eb.read.is": "Now",

  "eb.graph.y": "Rise at the end (mm)",
  "eb.graph.plates": "Plates",
  "eb.graph.plates.title": "Rise for each voltage on the plates",
  "eb.graph.plates.x": "Volts on the plates (kV)",
  "eb.graph.plates.caption": "Straight, until the beam hits a plate 25 mm from the middle",
  "eb.graph.current": "Coils",
  "eb.graph.current.title": "Rise for each current in the coils",
  "eb.graph.current.x": "Current in the coils (A)",
  "eb.graph.current.caption": "The other way round: more current bends it down",
  "eb.graph.label": "The beam ends {y} from the middle.",
  "eb.graph.speed": "Speed",
  "eb.graph.speed.title": "Speed for each gun voltage",
  "eb.graph.speed.x": "Gun, V (kV)",
  "eb.graph.speed.y": "Speed, v (10⁷ m/s)",
  "eb.graph.speed.caption": "Four times the volts for twice the speed",
  "eb.graph.speed.label": "With {v} the electrons leave at {s}.",

  "eb.walk.lead":
    "½mv² = eV gives the speed of an electron from a gun, and in this tube it is as good as right. But by that formula enough volts would make it go faster than light, and nothing does.",
  "eb.walk.label": "Volts of a stronger and stronger gun",
  "eb.walk.formula": "Speed by ½mv² = eV, as a share of light's",
  "eb.walk.full": "Speed that is measured",
  "eb.walk.step": "1% of the speed of light",
  "eb.walk.steps": "hundredths of the speed of light",
  "eb.walk.light": "Nothing goes faster than light",
  "eb.walk.light.words":
    "It is at {p}% of the speed of light, and is as hard to speed up as if its mass were {g} times as much or more.",
  "eb.walk.light.past":
    "The formula says faster than light. Really it is at {p}%, and more volts only bring it a little closer.",
  "eb.walk.try": "Give the gun more and more volts until ½mv² = eV is wrong.",
  "eb.walk.try.why":
    "Past {edge} you need Einstein's relativity. The energy still goes in, but less and less of it goes into speed. The old television tubes, at 25 kV, already had to allow for it.",

  "eb.try.double":
    "Give the gun twice the volts and leave the plates alone. How much does the beam bend now?",
  "eb.try.double.why":
    "Half as much: {from} became {to}. Faster electrons spend less time between the plates, so the push has less time to move them.",
  "eb.try.circle":
    "Switch the plates to 0 and bend the beam with the coils alone. Is the curve the same shape?",
  "eb.try.circle.why":
    "It is part of a circle, {r} cm in radius, not a parabola. The magnetic push turns with the electrons and is always square to the way they go.",
  "eb.try.balance":
    "With at least 0.4 kV on the plates, use the coils to bring the beam back to straight.",
  "eb.try.balance.why":
    "The pushes cancel: eE = Bev, so v = E ÷ B, which is {s}. The gun gives {v}. This is how J. J. Thomson measured the speed of the first electrons in 1897.",
  "eb.try.sort":
    "Leave both fields as they are, and change only the gun. Does the beam stay straight?",
  "eb.try.sort.fast":
    "No. Faster electrons feel a greater magnetic push and the same electric one, so the coils win. Only one speed goes straight through.",
  "eb.try.sort.slow":
    "No. Slower electrons feel a smaller magnetic push and the same electric one, so the plates win. Only one speed goes straight through.",

  "eb.puzzle.faster": "A stronger gun",
  "eb.puzzle.faster.ask":
    "The plates bend the beam up. The gun is about to go from 2 kV to 4 kV, and nothing else changes. How much will the beam bend?",
  "eb.puzzle.faster.more": "More",
  "eb.puzzle.faster.same": "Just as much",
  "eb.puzzle.faster.less": "Less",
  "eb.puzzle.faster.why":
    "The push is the same, but the electrons go through faster and it has less time to act. Twice the volts, half the bend.",
  "eb.puzzle.speed": "Bent, but how fast?",
  "eb.puzzle.speed.ask":
    "The beam is straight. The coils are about to be switched on and bend it. What will happen to the speed of the electrons?",
  "eb.puzzle.speed.faster": "They will speed up",
  "eb.puzzle.speed.same": "It will stay the same",
  "eb.puzzle.speed.slower": "They will slow down",
  "eb.puzzle.speed.why":
    "The magnetic push is always sideways, so it does no work. It changes which way they go and never how fast.",
  "eb.puzzle.gun": "What does the gun give?",
  "eb.puzzle.gun.ask":
    "The gun's supply has lost its display. Use the two fields to find its volts. The coils are on already.",
  "eb.puzzle.gun.label": "Volts of the gun, V",
  "eb.puzzle.gun.hint.balance":
    "Turn up the plates until the beam goes straight. Then the two pushes are equal.",
  "eb.puzzle.gun.hint.speed":
    "Then v = E ÷ B. Both fields are shown under their controls: with E in kV/m and B in mT, E ÷ B is v in 10⁶ m/s.",
  "eb.puzzle.gun.hint.all": "½mv² = eV, so V in kV is v × v ÷ 351.8, with v in 10⁶ m/s.",
  "eb.puzzle.gun.why":
    "It is {v} kV. You have measured the speed of something thousands of millions of millions of millions of millions of times lighter than a sugar cube.",

  "eb.why":
    "The gun lets electrons fall through V volts, which gives each an energy of eV = ½mv². Between the plates there is a push eE that is the same whatever they do, so the beam is a parabola. In the coils' field there is a push Bev, square to the way they go, so the beam is part of a circle of radius mv ÷ (Be). Put both together, and only electrons of speed E ÷ B go straight. From that speed and the volts of the gun you have e/m = v² ÷ (2V), which is 1.76 × 10¹¹ C/kg, always the same whatever metal the electrons come from. That was how it became clear that they are a part of every atom. The same two fields steer the beams in electron microscopes and sort atoms by mass.",
} as const;

addMessages(words);
