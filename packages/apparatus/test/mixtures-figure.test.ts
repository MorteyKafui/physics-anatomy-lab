import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "bun:test";

import { MIXTURES_ART } from "../src/mixtures-art";
import { MIXTURES_PARTS, MixturesFigure, MixturesPartView } from "../src/mixtures-figure";

const html = (props: Parameters<typeof MixturesFigure>[0]) =>
  renderToStaticMarkup(createElement(MixturesFigure, props));

describe("the method of mixtures figure", () => {
  test("water is drawn only where there is some, the calorimeter's only with its lid off", () => {
    expect(html({})).not.toContain("data-water");
    expect(html({ water: { beaker: 50 } })).toContain("data-water");
    expect(html({ water: { calorimeter: 50 }, covered: true })).not.toContain("pa-water-top");
    expect(html({ water: { calorimeter: 50 }, covered: false })).toContain("pa-water-top");
  });

  test("a part's shadow goes with it: the water bench has no balance, and no balance's shadow", () => {
    expect(html({})).toContain('data-shadow="balance"');
    const water = html({ parts: ["calorimeter", "cylinder", "tripod", "burner", "beaker"] });
    expect(water).not.toContain('data-shadow="balance"');
    expect(water).toContain('data-shadow="calorimeter"');
  });

  test("more water stands higher: the cylinder's surface rises with its volume", () => {
    const top = (cm3: number) => {
      const d = html({ water: { cylinder: cm3 }, parts: ["cylinder"] }).match(
        /d="M([\d.]+),([\d.]+)L[^"]*" class="pa-water-top"/,
      );
      return Number(d?.[2]);
    };
    expect(top(80)).toBeLessThan(top(40));
  });

  test("the mercury rises with the thermometer's reading", () => {
    const y = (c: number) =>
      Number(
        html({ thermometer: c }).match(
          /class="pa-mercury" d="M[\d.]+,[\d.]+L[\d.]+,([\d.]+)"/,
        )?.[1],
      );
    expect(y(60)).toBeLessThan(y(30));
    // One degree is the same step wherever it is on the scale.
    expect(Math.abs(y(30) - y(40) - (y(50) - y(60)))).toBeLessThan(0.2);
  });

  test("the lid lifts off with the thermometer and stirrer it carries", () => {
    const on = html({ covered: true });
    const off = html({ covered: false });
    expect(on).not.toContain('data-slot="lid" transform');
    expect(off).toContain('data-slot="lid" transform');
    expect(off).toMatch(/data-mercury="true" transform/);
  });

  test("the block in the calorimeter with the lid on is hidden; its thread still shows", () => {
    const inside = html({ block: "calorimeter", covered: true });
    expect(inside).not.toContain("data-block");
    expect(inside).toContain("data-thread");
    expect(html({ block: "beaker" })).toContain('data-block="beaker"');
  });

  test("the balance shows what it is given, and nothing when it is off", () => {
    expect(html({ display: "100.0" })).toContain(">100.0<");
    expect(html({})).not.toContain("data-display");
  });

  test("a part left off the bench is not drawn, and every part has a card of its own", () => {
    const out = html({ parts: ["calorimeter", "thermometer", "stirrer", "cylinder"] });
    expect(out).not.toContain('data-part="balance"');
    for (const p of MIXTURES_PARTS) {
      const card = renderToStaticMarkup(createElement(MixturesPartView, { part: p, apart: true }));
      expect(card).toContain("iso-");
    }
  });

  test("the drawing keeps to its materials: no colour written into the art", () => {
    for (const item of MIXTURES_ART.items) expect(item.svg).not.toMatch(/fill="#|stroke="#/);
  });
});
