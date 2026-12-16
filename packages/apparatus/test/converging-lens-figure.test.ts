import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "bun:test";

import { LENS_ART } from "../src/converging-lens-art";
import {
  LENS_HOLDERS,
  LENS_PARTS,
  LENS_VIEWBOX,
  LensFigure,
  LensPartView,
  markAt,
  scaleAt,
  scalePoint,
} from "../src/converging-lens-figure";

describe("the converging lens figure", () => {
  test("the scale runs from 0 on the left to 100 cm on the right, and a point on it gives back its place", () => {
    expect(scalePoint(0).x).toBeLessThan(scalePoint(1).x);
    for (const m of [0, 0.2, 0.355, 0.5, 1]) expect(scaleAt(scalePoint(m))).toBeCloseTo(m, 6);
  });

  test("each holder's centre mark lands on the scale where the holder stands", () => {
    for (const h of LENS_HOLDERS)
      for (const m of [0.1, 0.3, 0.7]) expect(scaleAt(markAt(h, m))).toBeCloseTo(m, 2);
  });

  test("every holder stays inside the drawing anywhere from 2 cm to 98 cm", () => {
    for (const h of LENS_HOLDERS) {
      const b = LENS_ART.boxes[h]!;
      for (const m of [0.02, 0.98]) {
        const s = m - LENS_ART.rest[h];
        const dx = LENS_ART.perMetre[0] * s;
        const dy = LENS_ART.perMetre[1] * s;
        expect(b[0] + dx).toBeGreaterThan(LENS_VIEWBOX.x - 1);
        expect(b[2] + dx).toBeLessThan(LENS_VIEWBOX.width + 1);
        expect(b[1] + dy).toBeGreaterThan(LENS_VIEWBOX.y - 1);
      }
    }
  });

  test("the holders are drawn nearest last, wherever they stand", () => {
    const html = renderToStaticMarkup(
      createElement(LensFigure, { at: { raybox: 0.1, lens: 0.3, screen: 0.7 } }),
    );
    const order = [...html.matchAll(/data-holder="([a-z-]+)"/g)].map((m) => m[1]);
    // Further along the scale is further from the viewer (LENS_ART.nearer), so drawn first.
    expect(LENS_ART.nearer).toBe(-1);
    expect(order.indexOf("screen")).toBeLessThan(order.indexOf("lens"));
    expect(order.indexOf("lens")).toBeLessThan(order.indexOf("raybox"));
  });

  test("the screen shows the image only when there is one, blurred unless it is sharp", () => {
    const none = renderToStaticMarkup(createElement(LensFigure, {}));
    expect(none).not.toContain("data-image");
    const sharp = renderToStaticMarkup(
      createElement(LensFigure, { image: { half: 0.01, blur: 0, offset: 0 } }),
    );
    expect(sharp).toContain("data-image");
    expect(sharp).not.toContain("filter=");
    const blurred = renderToStaticMarkup(
      createElement(LensFigure, { image: { half: 0.01, blur: 0.004, offset: 0 } }),
    );
    expect(blurred).toContain("feGaussianBlur");
  });

  test("a part left off the bench is not drawn, and every part has a card of its own", () => {
    const html = renderToStaticMarkup(
      createElement(LensFigure, { parts: ["rule", "lens", "pin-object", "pin-search"] }),
    );
    expect(html).not.toContain('data-holder="screen"');
    expect(html).not.toContain('data-holder="raybox"');
    for (const p of LENS_PARTS) {
      const card = renderToStaticMarkup(createElement(LensPartView, { part: p, apart: true }));
      expect(card).toContain("iso-solid");
    }
  });

  test("the drawing keeps to its materials: no colour written into the art", () => {
    for (const item of LENS_ART.items) expect(item.svg).not.toMatch(/fill="#|stroke="#/);
  });
});
