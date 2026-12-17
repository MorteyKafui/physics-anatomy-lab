import { describe, expect, test } from "bun:test";

import {
  checkDialReading,
  checkLead,
  meterDrillReadings,
  ohmsLaw,
  ohmsLawWorld,
  CORRECT_LEADS,
  nextLead,
  nextOhmsLawPlace,
  nextOhmsLawReading,
  OHMS_LAW_SECOND_SET,
  OHMS_LAW_READING_PLAN,
  rightLeadFor,
  wiredRight,
  wrongLeadsOf,
  type Lead,
  type LeadMistake,
} from "../src";

describe("checkLead: a lead judged the moment it is joined", () => {
  test.each([...CORRECT_LEADS])("the diagram's lead %s ~ %s is right", (a, b) => {
    expect(checkLead([a, b])).toBeUndefined();
    expect(checkLead([b, a])).toBeUndefined();
  });
  test("a lead between two terminals of one net is right however it is routed", () => {
    // R.1 and V+ are both joined to the cell's + in the diagram.
    expect(checkLead(["R.1", "V+"])).toBeUndefined();
  });
  test.each([
    [["jockey", "wire.Q"], "jockey-to-q"],
    [["R.2", "A-"], "ammeter-reversed"],
    [["A+", "wire.Q"], "ammeter-reversed"],
    [["V+", "cell-"], "voltmeter-reversed"],
    [["V-", "cell+"], "voltmeter-reversed"],
    [["V-", "R.2"], "voltmeter-across-resistor"],
    [["A+", "cell+"], "ammeter-across-cell"],
    [["V+", "wire.Q"], "voltmeter-in-series"],
    [["cell+", "cell-"], "short-circuit"],
    [["cell+", "key.2"], "short-circuit"],
    [["R.1", "wire.P"], "not-in-diagram"],
  ] as [Lead, LeadMistake][])("%j is %s", (lead, mistake) => {
    expect(checkLead(lead)).toBe(mistake);
  });
});

describe("nextLead: the coach always knows the next lead", () => {
  test("joining each next lead in turn wires the circuit right, and then there is none", () => {
    const leads: Lead[] = [];
    for (let i = 0; i < CORRECT_LEADS.length; i++) {
      const l = nextLead(leads);
      expect(l).toBeDefined();
      leads.push(l!);
    }
    expect(nextLead(leads)).toBeUndefined();
    expect(wiredRight(leads)).toBe(true);
  });
  test("the right lead for a wrong one shares a terminal with it", () => {
    expect(rightLeadFor(["jockey", "wire.Q"], [])).toEqual(["jockey", "wire.P"]);
    expect(rightLeadFor(["R.2", "A-"], [])).toEqual(["R.2", "A+"]);
  });
  test("a wrong lead does not count, so it never blocks the next one", () => {
    const leads: Lead[] = [["jockey", "wire.Q"]];
    expect(wrongLeadsOf(leads)).toEqual(leads);
    expect(nextLead(leads)).toEqual(CORRECT_LEADS[0]);
  });
});

describe("nextOhmsLawReading: guided measuring in the question's order", () => {
  test("off the wire first, then 40 to 80 cm, then the second set back down, as the book takes them", () => {
    expect(OHMS_LAW_READING_PLAN).toEqual([
      "none",
      0.4,
      0.5,
      0.6,
      0.7,
      0.8,
      0.8,
      0.7,
      0.6,
      0.5,
      0.4,
      "none",
    ]);
    expect(nextOhmsLawReading([])).toBe("none");
    expect(nextOhmsLawReading([0])).toBe(0.4);
    expect(nextOhmsLawReading([0, 0.4, 0.5])).toBe(0.6);
    const firstSet = [0, 0.4, 0.5, 0.6, 0.7, 0.8];
    expect(nextOhmsLawPlace(firstSet)).toBe(OHMS_LAW_SECOND_SET);
    expect(nextOhmsLawReading(firstSet)).toBe(0.8);
    expect(nextOhmsLawReading([...firstSet, 0.8, 0.7])).toBe(0.6);
    expect(nextOhmsLawReading([...firstSet, 0.8, 0.7, 0.6, 0.5, 0.4])).toBe("none");
    expect(nextOhmsLawReading([...firstSet, 0.8, 0.7, 0.6, 0.5, 0.4, 0])).toBeUndefined();
  });

  test("a reading taken out of order fills its own place, and each place is read twice", () => {
    // 60 cm read early: the coach still asks for 40 and 50 first, then skips 60.
    expect(nextOhmsLawReading([0, 0.6])).toBe(0.4);
    expect(nextOhmsLawReading([0, 0.6, 0.4, 0.5])).toBe(0.7);
    // A third reading at one place does not stand in for another place's.
    expect(nextOhmsLawReading([0, 0.4, 0.4, 0.4])).toBe(0.5);
  });
});

describe("the meter-reading drill", () => {
  test("its readings are the bench's own, one per place the question sets, to each least count", () => {
    const world = ohmsLawWorld(424242);
    const r = meterDrillReadings(world);
    expect(r).toHaveLength(ohmsLaw.jockeyPositions.length);
    for (const { current, voltage } of r) {
      expect(
        Math.abs(
          current / world.ammeter.resolution - Math.round(current / world.ammeter.resolution),
        ),
      ).toBeLessThan(1e-9);
      expect(
        Math.abs(
          voltage / world.voltmeter.resolution - Math.round(voltage / world.voltmeter.resolution),
        ),
      ).toBeLessThan(1e-9);
      expect(current).toBeGreaterThan(0);
      expect(current).toBeLessThanOrEqual(world.ammeter.scale![1]);
    }
    // Further from P, more current and a lower terminal p.d.
    expect(r.at(-1)!.current).toBeGreaterThan(r[0]!.current);
    expect(r.at(-1)!.voltage).toBeLessThan(r[0]!.voltage);
  });
  test.each([
    ["0.62", 0.62, 0.02, "right"],
    ["0,62 A", 0.62, 0.02, "right"],
    ["0.6", 0.62, 0.02, "short"],
    ["0.64", 0.62, 0.02, "wrong"],
    ["1.9", 1.9, 0.05, "short"],
    ["1.90", 1.9, 0.05, "right"],
    ["1.95", 1.9, 0.05, "wrong"],
    ["", 1.9, 0.05, "empty"],
  ] as const)("%s for a needle at %d (least count %d) is %s", (answer, shown, res, want) => {
    expect(checkDialReading(answer, shown, res)).toBe(want);
  });
});
