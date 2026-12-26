// Each simulation's name, on its own: every page's menus have the names, and none of them needs the
// rest of a card's words (cards.ts), which the homepage would otherwise download for each one.
import { addMessages } from "../index";

export const names = {
  "sim.name.vibrating-string": "Vibrating string",
  "sim.name.resonance-tube": "Resonance tube",
  "sim.name.helmholtz-resonator": "Singing flask",
  "sim.name.laser-and-slits": "Laser and slits",
  "sim.name.mass-on-a-spring": "Mass on a spring",
  "sim.name.projectile-launcher": "Projectile launcher",
  "sim.name.trolley-on-a-ramp": "Trolley on a ramp",
  "sim.name.collisions": "Collisions on an air track",
  "sim.name.metre-rule": "Balancing a metre rule",
  "sim.name.doppler-effect": "Doppler effect",
  "sim.name.ripple-tank": "Ripple tank",
  "sim.name.planets-and-orbits": "Planets and orbits",
  "sim.name.lenses": "Lenses",
  "sim.name.glass-and-prism": "Glass block and prism",
  "sim.name.capacitor": "Capacitor",
  "sim.name.circuit-bench": "Circuit bench",
  "sim.name.electric-field": "Electric field",
  "sim.name.force-on-a-wire": "Force on a wire",
  "sim.name.magnet-and-coil": "Magnet and coil",
  "sim.name.ac-circuit": "A.C. circuit",
  "sim.name.floating-and-sinking": "Floating and sinking",
  "sim.name.ice-to-steam": "Ice to steam",
  "sim.name.photoelectric-effect": "Photoelectric effect",
  "sim.name.radioactive-decay": "Radioactive decay",
  "sim.name.electron-beam": "Electron beam",
  "sim.name.light-from-hydrogen": "Light from hydrogen",
  "sim.name.lamps": "Lamps in series and parallel",
  "sim.name.gas-syringe": "Gas in a syringe",
} as const;

addMessages(names);
