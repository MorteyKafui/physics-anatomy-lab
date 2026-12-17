import { describe, expect, test } from "bun:test";

import { SONOMETER_SETUP as FIGURE } from "@pa/apparatus/sonometer";

import {
  firstTubeResonance,
  SONOMETER_SETUP,
  SONOMETER_START,
  sonometerAt,
} from "../src/app/_landing/simulation-setups";
import { SIMULATIONS } from "../src/app/_landing/simulations";

// The numbers the approved board (design/mockups/LandingSimulations.dc.html) prints, which the
// page must compute from @pa/physics rather than type in.
describe("the landing page's simulations", () => {
  test("the sonometer starts at its first resonance with the 256 Hz fork: 39.0 cm", () => {
    expect((SONOMETER_START * 100).toFixed(1)).toBe("39.0");
    const r = sonometerAt(SONOMETER_START)!;
    // The board printed 256.1 Hz; the model gives 256.0 Hz at exactly 39.0 cm, and the page shows
    // the model's value.
    expect(r.frequency.toFixed(1)).toBe("256.0");
    expect(r.speed.toFixed(1)).toBe("199.7");
  });

  test("shortening the wire raises the note: f is inversely proportional to l", () => {
    const long = sonometerAt(0.8)!.frequency;
    const short = sonometerAt(0.4)!.frequency;
    expect(short / long).toBeCloseTo(2, 10);
  });

  test("the resonance tube first booms 15.8 cm below the mouth for a 512 Hz fork at 28 °C", () => {
    expect((firstTubeResonance()! * 100).toFixed(1)).toBe("15.8");
  });

  test("the vibrating string and the resonance tube are built so far", () => {
    expect(SIMULATIONS.filter((s) => s.live).map((s) => s.id)).toEqual([
      "vibrating-string",
      "resonance-tube",
    ]);
  });

  test("the landing's set-up is the live figure's: reach and pulley loss", () => {
    expect(SONOMETER_SETUP.reach).toEqual([...FIGURE.reach]);
    expect(SONOMETER_SETUP.pulleyLoss).toBe(FIGURE.pulleyLoss);
  });
});
