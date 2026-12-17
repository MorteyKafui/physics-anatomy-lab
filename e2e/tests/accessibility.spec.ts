import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { WEB } from "../playwright.config";

// Every page we ship. Add each new route here when it is built.
const pages = [
  { name: "landing", url: WEB },
  { name: "terms of use", url: `${WEB}/terms` },
  { name: "privacy policy", url: `${WEB}/privacy` },
  { name: "experiments", url: `${WEB}/experiments` },
  { name: "an experiment page", url: `${WEB}/experiments/ohms-law` },
  { name: "the team", url: `${WEB}/about` },
  { name: "partners", url: `${WEB}/partners` },
  { name: "contribute", url: `${WEB}/contribute` },
  { name: "donate", url: `${WEB}/donate` },
  { name: "simulations", url: `${WEB}/simulations` },
  { name: "the vibrating string simulation", url: `${WEB}/simulations/vibrating-string` },
  { name: "the resonance tube simulation", url: `${WEB}/simulations/resonance-tube` },
  { name: "the singing flask simulation", url: `${WEB}/simulations/helmholtz-resonator` },
];

for (const { name, url } of pages) {
  test(`${name} has no serious or critical accessibility issues`, async ({ page }) => {
    await page.goto(url);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const blocking = violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.help} (${v.nodes.length} element(s))`);
    expect(blocking).toEqual([]);
  });
}
