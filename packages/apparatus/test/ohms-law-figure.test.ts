import { CORRECT_LEADS, TERMINALS } from "@pa/experiments";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "bun:test";

import { OHMS_LAW_ART } from "../src/ohms-law-art";
import {
  OHMS_LAW_LAB_VIEWBOX,
  OHMS_LAW_PARTS,
  OhmsLawFigure,
  ohmsLawPartBox,
  OhmsLawPartView,
  pjAt,
  terminalAt,
  wirePoint,
} from "../src/ohms-law-figure";

describe("the Ohm's law figure", () => {
  test("every terminal of the circuit has a place in the drawing, inside the lab's view", () => {
    const v = OHMS_LAW_LAB_VIEWBOX;
    for (const t of TERMINALS) {
      const p = terminalAt(t);
      expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
      expect(p.x).toBeGreaterThan(v.x);
      expect(p.x).toBeLessThan(v.x + v.width);
      expect(p.y).toBeGreaterThan(v.y);
      expect(p.y).toBeLessThan(v.y + v.height);
    }
  });

  // 38 drawing units is 26 px on a phone-width bench: room for two 24 px buttons (WCAG 2.2).
  test("no two terminals are closer than a finger's width, even on a phone", () => {
    const pts = TERMINALS.map((t) => terminalAt(t));
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++)
        expect(Math.hypot(pts[i]!.x - pts[j]!.x, pts[i]!.y - pts[j]!.y)).toBeGreaterThan(38);
  });

  test("the wire runs from P on the left to Q on the right, and a point on it gives back its PJ", () => {
    expect(wirePoint(0).x).toBeLessThan(wirePoint(1).x);
    for (const pj of [0, 0.25, 0.4, 0.5, 0.8, 1]) expect(pjAt(wirePoint(pj))).toBeCloseTo(pj, 6);
  });

  test("the jockey's terminal moves with it, and lifts when it is lifted", () => {
    const pressed = terminalAt("jockey", { at: 0.6, pressed: true });
    const lifted = terminalAt("jockey", { at: 0.6, pressed: false });
    expect(lifted.y).toBeLessThan(pressed.y);
    expect(terminalAt("jockey", { at: 0.8, pressed: true }).x).toBeGreaterThan(pressed.x);
  });

  test("each meter's needle sweeps from left (zero) to right (full scale)", () => {
    for (const d of Object.values(OHMS_LAW_ART.dials)) {
      expect(d.from).toBeGreaterThan(Math.PI / 2);
      expect(d.to).toBeLessThan(Math.PI / 2);
      expect(d.radius).toBeGreaterThan(38);
    }
  });

  test("every part has a box for its card", () => {
    for (const p of OHMS_LAW_PARTS) {
      const b = ohmsLawPartBox(p);
      expect(b.width).toBeGreaterThan(0);
      expect(b.height).toBeGreaterThan(0);
    }
  });
});

describe("drawing the bench", () => {
  const draw = (props: Record<string, unknown>) =>
    renderToStaticMarkup(createElement(OhmsLawFigure, props));

  test("each lead the student joined is drawn, red on the + side, and a wrong one is marked", () => {
    const html = draw({ leads: CORRECT_LEADS, wrongLeads: [CORRECT_LEADS[0]] });
    for (const [a, b] of CORRECT_LEADS) expect(html).toContain(`data-lead="${a}~${b}"`);
    expect(html).toContain('data-material="lead-red"');
    expect(html).toContain('data-mark="wrong"');
  });

  test("both needles are drawn, and only the parts on the bench", () => {
    const html = draw({ parts: ["cells", "ammeter"] });
    expect(html).toContain('data-needle="ammeter"');
    expect(html).not.toContain('data-needle="voltmeter"');
    expect(html).not.toContain('data-part="wire"');
  });

  test("taken apart, the cells, the plug and the jockey lift and the needles and leads go", () => {
    const html = draw({ apart: 1, leads: CORRECT_LEADS });
    expect(html).not.toContain("data-needle");
    expect(html).not.toContain("data-lead");
    expect(html).toMatch(/data-part="cells"[^>]*transform="translate\(/);
  });

  test("every part has its own view for its card, assembled and taken apart", () => {
    for (const part of OHMS_LAW_PARTS)
      for (const apart of [false, true])
        expect(renderToStaticMarkup(createElement(OhmsLawPartView, { part, apart }))).toContain(
          "<svg",
        );
  });
});
