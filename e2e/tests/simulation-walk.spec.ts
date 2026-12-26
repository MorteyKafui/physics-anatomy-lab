import { expect, test } from "@playwright/test";
import { WEB } from "../playwright.config";
import { more, type } from "./sims";

// "Where the model breaks" (ModelBreaks board), at the foot of every simulation's
// panel, closed until it is asked for.
const SIMS = [
  {
    id: "vibrating-string",
    slider: /How far the wire swings/,
    start: "holds",
    to: "3",
    then: "breaks",
    fresh: "The wire stretches as it swings",
    key: "Breaks past 1.0 mm",
  },
  {
    id: "resonance-tube",
    slider: /How wide the tube is/,
    start: "holds",
    to: "1",
    then: "breaks",
    fresh: "Air drags on the tube's wall",
    key: "Breaks below 2.5 cm",
  },
  {
    id: "helmholtz-resonator",
    slider: /How wide the neck is/,
    start: "breaks",
    to: "1",
    then: "holds",
    fresh: "The air in the neck squeezes as well as moves",
    key: "Breaks past 1.3 cm",
  },
  {
    id: "laser-and-slits",
    slider: /How fine the slits are/,
    start: "holds",
    to: "600",
    then: "breaks",
    fresh: "The light leaves at a wide angle",
    key: "Breaks past",
  },
  {
    id: "lenses",
    slider: /How wide the lens is open/,
    start: "holds",
    to: "3.9",
    then: "breaks",
    fresh: "The faces of the lens are round",
    key: "Breaks past",
  },
  {
    id: "capacitor",
    slider: /Pulled apart to/,
    start: "holds",
    to: "30",
    then: "breaks",
    fresh: "The field spills past the edges",
    key: "Breaks past",
  },
  {
    id: "circuit-bench",
    slider: /Each of the two resistors/,
    start: "holds",
    to: "10",
    then: "breaks",
    fresh: "The voltmeter carries current too",
    key: "Breaks past",
  },
  {
    id: "electric-field",
    slider: /Between two spheres of/,
    start: "holds",
    to: "5",
    then: "breaks",
    fresh: "The charge moves over the metal",
    key: "Breaks below",
  },
  {
    id: "force-on-a-wire",
    slider: /Length of a wire with 4 A/,
    start: "holds",
    to: "8",
    then: "breaks",
    fresh: "The field fades past the poles",
    key: "Breaks past",
  },
  {
    id: "magnet-and-coil",
    slider: /Speed of a magnet through 600 turns/,
    start: "holds",
    to: "10",
    then: "breaks",
    fresh: "The coil's own inductance holds the current back",
    key: "Breaks past",
  },
  {
    id: "ac-circuit",
    slider: /Resistor in a tuned circuit/,
    start: "holds",
    to: "50",
    then: "breaks",
    fresh: "The coil's own wire has resistance",
    key: "Breaks below",
  },
  {
    id: "floating-and-sinking",
    slider: /Thickness of a steel pin/,
    start: "holds",
    to: "2",
    then: "breaks",
    fresh: "Surface tension",
    key: "Breaks below",
  },
  {
    id: "ice-to-steam",
    slider: /Heater under 200 g of ice/,
    start: "holds",
    to: "60",
    then: "breaks",
    fresh: "The beaker loses heat to the room",
    key: "Breaks below",
  },
  {
    id: "photoelectric-effect",
    slider: /Work function of the collector/,
    start: "holds",
    to: "4",
    then: "breaks",
    fresh: "The collector is another metal",
    key: "Breaks past",
  },
  {
    id: "radioactive-decay",
    slider: /How many reach the tube each second/,
    start: "holds",
    to: "2000",
    then: "breaks",
    fresh: "The tube is blind after each count",
    key: "Breaks past",
  },
  {
    id: "electron-beam",
    slider: /Volts of a stronger and stronger gun/,
    start: "holds",
    to: "300",
    then: "breaks",
    fresh: "Nothing goes faster than light",
    key: "Breaks past",
  },
  {
    id: "light-from-hydrogen",
    slider: /Mass of the nucleus, in electrons/,
    start: "holds",
    to: "1800",
    then: "breaks",
    fresh: "The nucleus moves too",
    key: "Breaks below",
  },
  {
    id: "lamps",
    slider: /Voltage across one lamp/,
    start: "holds",
    to: "2",
    then: "breaks",
    fresh: "The filament is cooler, and resists less",
    key: "Breaks below",
  },
  {
    id: "gas-syringe",
    slider: /Time taken to push the plunger/,
    start: "holds",
    to: "1",
    then: "breaks",
    fresh: "The air warms as it is squeezed",
    key: "Breaks below",
  },
  {
    id: "glass-and-prism",
    slider: /Colour of the light/,
    start: "holds",
    to: "410",
    then: "breaks",
    fresh: "The index depends on the colour",
    key: "Breaks below",
  },
  {
    id: "mass-on-a-spring",
    slider: /How heavy the spring is/,
    start: "holds",
    to: "200",
    then: "breaks",
    fresh: "The spring has to move itself",
    key: "Breaks past",
  },
  {
    id: "projectile-launcher",
    slider: /How fast the ball leaves/,
    start: "holds",
    to: "20",
    then: "breaks",
    fresh: "The air pushes back",
    key: "Breaks past",
  },
  {
    id: "trolley-on-a-ramp",
    slider: /How much of the trolley is wheel/,
    start: "holds",
    to: "40",
    then: "breaks",
    fresh: "The wheels have to be turned",
    key: "Breaks past",
  },
  {
    id: "collisions",
    slider: /How far the track is out of level/,
    start: "holds",
    to: "5",
    then: "breaks",
    fresh: "The track slopes",
    key: "Breaks past",
  },
  {
    id: "metre-rule",
    slider: /How far the knife edge is moved/,
    start: "holds",
    to: "10",
    then: "breaks",
    fresh: "The rule's own weight turns it",
    key: "Breaks past",
  },
  {
    id: "ripple-tank",
    slider: /How often the motor shakes the water/,
    start: "holds",
    to: "10",
    then: "breaks",
    fresh: "The waves are not long beside the depth",
    key: "Breaks past",
  },
  {
    id: "doppler-effect",
    slider: /How fast the siren comes toward you/,
    start: "holds",
    to: "100",
    then: "breaks",
    fresh: "The siren closes up its own waves",
    key: "Breaks past",
  },
  {
    id: "planets-and-orbits",
    slider: /How heavy the planet is/,
    start: "holds",
    to: "100",
    then: "breaks",
    fresh: "The star is pulled round too",
    key: "Breaks past",
  },
] as const;

// The first-run tour has its own tests (simulation-tour.spec.ts): put it away here.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    (ids) => {
      for (const id of ids) window.localStorage.setItem(`pa.sim.tour:${id}`, "1");
    },
    SIMS.map((s) => s.id),
  );
});

for (const sim of SIMS)
  test(`${sim.id}: the walk crosses the edge, moves the lists and finds its prompt`, async ({
    page,
  }) => {
    await page.goto(`${WEB}/simulations/${sim.id}`);
    await more(page, "walk");
    const walk = page.getByRole("region", { name: "Where the model breaks" });
    const verdict = walk.locator("p[role=status]");
    const fresh = walk.getByRole("region", { name: "New at this size" });
    const safe = walk.getByRole("region", { name: "Still safe to ignore" });
    const list = (side: string) => (side === "breaks" ? fresh : safe);
    await expect(verdict).toContainText(`The formula ${sim.start} here.`);
    await expect(walk).toContainText(sim.key);
    await expect(list(sim.start)).toContainText(sim.fresh);
    const prompt = page.locator('[data-prompt="walk"]');
    await expect(prompt).not.toHaveAttribute("data-found", "");

    const bench = await page.locator("[data-readout]").textContent();
    const typed = walk.getByRole("textbox");
    await typed.fill(sim.to);
    await typed.press("Enter");
    await expect(verdict).toContainText(`The formula ${sim.then} here.`);
    await expect(list(sim.then)).toContainText(sim.fresh);
    await expect(prompt).toHaveAttribute("data-found", "");
    // The walk is a thought experiment: the bench stays as the visitor set it.
    expect(await page.locator("[data-readout]").textContent()).toBe(bench);

    // Reset puts the walk back where it started.
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(verdict).toContainText(`The formula ${sim.start} here.`);
  });

test("the slider answers the keyboard, and the walk follows the bench", async ({ page }) => {
  await page.goto(`${WEB}/simulations/vibrating-string`);
  await more(page, "walk");
  const walk = page.getByRole("region", { name: "Where the model breaks" });
  const slider = walk.getByRole("slider", { name: /How far the wire swings/ });
  await slider.focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "1.5 millimetres");
  await page.keyboard.press("ArrowLeft");
  await expect(slider).toHaveAttribute("aria-valuetext", "1.4 millimetres");
  await walk.getByRole("button", { name: "Larger by 0.1 mm" }).click();
  await expect(slider).toHaveAttribute("aria-valuetext", "1.5 millimetres");
  const formula = walk.locator("[data-formula]");
  await type(page, "length", "39");
  await expect(formula).toHaveText("256.04 Hz");
  // Half the wire between the bridges, twice the note.
  await type(page, "length", "19.5");
  await expect(formula).toHaveText("512.09 Hz");
});

test("tabbing to the walk's controls on a phone never hides them under the bars", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${WEB}/simulations/vibrating-string`);
  await more(page, "walk");
  const walk = page.getByRole("region", { name: "Where the model breaks" });
  const slider = walk.getByRole("slider");
  await walk.getByRole("button", { name: "Larger by 0.1 mm" }).focus();
  await page.keyboard.press("Tab");
  await expect(slider).toBeFocused();
  // The page scrolls smoothly: once it has arrived, the slider is what a finger there touches.
  const touched = () =>
    slider.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
    });
  await expect.poll(touched).toBe(true);
});

test("on a phone the walk fits the width of the screen, and nothing runs past the narrowest", async ({
  page,
}) => {
  test.setTimeout(60_000);
  for (const sim of SIMS) {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`${WEB}/simulations/${sim.id}`);
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth);
    await expect(page.locator(".sim-graph-head")).toBeAttached();
    // A phone lays the page out for a moment at the size it had before.
    await expect.poll(wide, `${sim.id} at 360`).toBeLessThanOrEqual(360);
    // Letters are a little wider on some machines and phones: it must not depend on ours.
    const spread = await page.addStyleTag({
      content: ".sim-graph-head { letter-spacing: 0.4px }",
    });
    await expect.poll(wide, `${sim.id} at 360, wider letters`).toBeLessThanOrEqual(360);
    await spread.evaluate((el) => (el as Element).remove());
    await page.setViewportSize({ width: 390, height: 844 });
    await more(page, "walk");
    const box = await page.getByRole("region", { name: "Where the model breaks" }).boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    expect(await wide(), sim.id).toBeLessThanOrEqual(390);
  }
});
