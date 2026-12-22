import { describe, expect, test } from "bun:test";

import {
  markLensScript,
  markMixturesScript,
  markOhmsLawScript,
  markPinsScript,
  type MarkedSection,
} from "../src";

/**
 * A table typed in with no reading taken on the bench: its headings and working can still earn
 * marks, but nothing about how the readings were taken can.
 */
const typed = {
  tabulated: true,
  table: [],
  plotted: false,
  line: false,
  triangle: false,
  graph: [],
  analysis: [],
  precautions: 0,
};
const item = (m: { sections: MarkedSection[] }, id: string) =>
  m.sections.flatMap((s) => s.items).find((i) => i.id === id);

describe("a table with no readings behind it", () => {
  test("the lens: no marks for sharp images, the axis or the centre marks", () => {
    const m = markLensScript({
      ...typed,
      coaxial: true,
      centreMarks: true,
      distances: 0,
      blurred: 0,
      reciprocalColumns: [],
      rightGraph: false,
      intercepts: 0,
      m1: false,
      m2: false,
      f: false,
    });
    for (const id of ["sharp", "coaxial", "centreMarks"])
      expect(item(m, id)).toMatchObject({ got: 0, lost: { key: "noReadings" } });
  });

  test("the pins: no marks for no parallax or for the eye on the axis", () => {
    const m = markPinsScript({
      ...typed,
      tipsLevel: false,
      eyeOnAxis: true,
      distances: 0,
      parallaxLeft: 0,
      formulaColumns: [],
      rightGraph: false,
      slope: false,
      f: false,
    });
    for (const id of ["noParallax", "eyeOnAxis"])
      expect(item(m, id)).toMatchObject({ got: 0, lost: { key: "noReadings" } });
  });

  test("the mixtures: no marks for reading the highest temperature", () => {
    const m = markMixturesScript({
      ...typed,
      covered: false,
      stirred: false,
      volumes: 0,
      early: 0,
      formulaColumns: [],
      rightGraph: false,
      slope: false,
      intercept: false,
      W: false,
    });
    expect(item(m, "highest")).toMatchObject({ got: 0, lost: { key: "noReadings" } });
  });

  test("Ohm's law: no mark for opening the key between readings", () => {
    const m = markOhmsLawScript({
      ...typed,
      wired: false,
      voltmeterAcross: false,
      positions: 0,
      noContact: false,
      keyOpened: true,
      meanColumns: [],
      iAgainstV: false,
      slope: false,
      E: false,
      r: false,
    });
    expect(item(m, "keyOpened")).toMatchObject({ got: 0, lost: { key: "noReadings" } });
  });
});
