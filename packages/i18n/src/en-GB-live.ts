/**
 * English (en-GB) messages for the live tiles and What changed (design/mockups/LiveTiles.dc.html).
 * Registered by importing "@pa/i18n/live" in their panel, which loads only once a reading is
 * taken, so the lab's first download does not carry them. The student's own readings only.
 */
export const enGBLive = {
  "lab.live.label": "Your readings",
  "lab.live.readings": "Measured so far",
  "lab.live.of": "{n} of {target}",
  "lab.live.reading": "reading {n}",
  "lab.live.was": "was {value}",
  "lab.live.set": "set, not yet measured",
  "lab.live.measureIt": "measure it",
  "lab.live.changed": "What changed",
  "lab.live.first":
    "Your first reading. Change one thing, take the next, and this will show what changed between them.",
  "lab.live.setNote":
    "You changed {name}. Measure again to find out what that does: the lab never tells you before you measure.",
  "lab.live.why.repeat":
    "The same setting again: a repeat reading. In a careful run, repeats agree closely.",
  "lab.live.why.simple-pendulum":
    "l went × {lf} and T² went × {t2f}. In a careful run these match: that is why T² against l is a straight line.",
  "lab.live.why.ohms-law":
    "In a careful run, as I rises V falls: the cells lose more p.d. inside themselves (I r).",
  "lab.live.why.lens":
    "1/u + 1/v was {a} cm⁻¹ and is now {b} cm⁻¹. In a careful run it stays the same: 1/f.",
  "lab.live.why.pins":
    "1/x + 1/y was {a} cm⁻¹ and is now {b} cm⁻¹. In a careful run it stays the same: 1/f.",
  "lab.live.why.method-of-mixtures":
    "In a careful run, the more cold water, the smaller the rise: the same heat is shared among more water.",
  "lab.live.why.method-of-mixtures-solid":
    "In a careful run, a heavier solid gives a bigger rise: it brings more heat into the same water.",
  "lab.live.tile.simple-pendulum.l": "Length, l",
  "lab.live.tile.simple-pendulum.t": "t for 20 swings",
  "lab.live.tile.simple-pendulum.T": "T = t / 20",
  "lab.live.tile.simple-pendulum.T2": "T²",
  "lab.live.tile.ohms-law.PJ": "Jockey at, PJ",
  "lab.live.tile.ohms-law.I": "Current, I",
  "lab.live.tile.ohms-law.V": "Terminal p.d., V",
  "lab.live.tile.converging-lens.u": "Object distance, u",
  "lab.live.tile.converging-lens.v": "Image distance, v",
  "lab.live.tile.converging-lens-pins.x": "Object pin, x",
  "lab.live.tile.converging-lens-pins.y": "Search pin, y",
  "lab.live.tile.method-of-mixtures.V": "Cold water, V",
  "lab.live.tile.method-of-mixtures.start": "Starting temperature",
  "lab.live.tile.method-of-mixtures.highest": "Highest temperature",
  "lab.live.tile.method-of-mixtures.rise": "Rise, T",
  "lab.live.tile.method-of-mixtures-solid.m": "Mass of the solid, m",
  "lab.live.tile.method-of-mixtures-solid.start": "Starting temperature",
  "lab.live.tile.method-of-mixtures-solid.highest": "Highest temperature",
  "lab.live.tile.method-of-mixtures-solid.rise": "Rise",
} as const;
