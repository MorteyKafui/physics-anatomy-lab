import { expect, type Page } from "@playwright/test";

import { SIMULATIONS } from "../../apps/web/src/app/_landing/simulations";
import { names } from "../../packages/i18n/src/simulations/names";
import { WEB } from "../playwright.config";

// Helpers for the simulation screen (design/mockups/redesign/sims.html, ADR 0061), the same for
// every simulation: the panel is in the page on a phone too, so nothing here asks the screen size.

/** Every simulation that is built, by the site's own list, with its name on screen. */
export const SIMS = SIMULATIONS.filter((s) => s.live).map(({ id, topic }) => ({
  id,
  topic,
  name: names[`sim.name.${id}`],
}));

/** Opens a simulation with its first-run tour put away (simulation-tour.spec.ts tests the tour). */
export async function openSim(page: Page, id: string, query = "") {
  await page.addInitScript((i) => window.localStorage.setItem(`pa.sim.tour:${i}`, "1"), id);
  await page.goto(`${WEB}/simulations/${id}${query}`);
  await expect(page.locator(".sim-bench .iso-stage svg").first()).toBeAttached();
}

/** Opens one of the parts at the panel's foot, if it is closed. */
export async function more(page: Page, id: "puzzles" | "see" | "readings" | "why" | "walk") {
  const part = page.locator(`[data-more="${id}"]`);
  if ((await part.getAttribute("open")) === null) await part.locator("summary").click();
  await expect(part).toHaveAttribute("open", "");
}

/** Waits until the graph is drawn at its own size on this screen: its first drawing is a guess. */
export async function graphFitted(page: Page) {
  const svg = page.locator(".sim-graph-plot > svg");
  await expect
    .poll(() =>
      svg.evaluate((el) => {
        const { width, height } = (el as SVGSVGElement).viewBox.baseVal;
        const box = el.parentElement!;
        return width === box.clientWidth && height === box.clientHeight;
      }),
    )
    .toBe(true);
}

export const reading = (page: Page, id: string) => page.locator(`[data-reading="${id}"]`);
export const readout = (page: Page) => page.locator("[data-readout]");

/** A number control's box, and typing into it. */
export const box = (page: Page, control: string) =>
  page.locator(`[data-control="${control}"] .sim-num`);
export async function type(page: Page, control: string, value: string) {
  await box(page, control).fill(value);
  await box(page, control).press("Enter");
}

/** What has just been found, by the prompt's id. */
export const found = (page: Page, prompt: string) =>
  page.locator(`[data-prompt="${prompt}"][data-found]`);
export const said = (page: Page) => page.locator(".sim-said");
export const tool = (page: Page, name: string) =>
  page.getByRole("group", { name: "Tools" }).getByRole("button", { name });

/** Waits until a simulation is whole on the device (ADR 0066): opening it once keeps it. */
export async function onDevice(page: Page, id: string) {
  await expect
    .poll(
      () =>
        page.evaluate(async (i) => {
          for (const name of await caches.keys())
            if (
              name.startsWith(`simulation:${i}:`) &&
              (await caches.match("/simulations/kept", { cacheName: name }))
            )
              return true;
          return false;
        }, id),
      { timeout: 60_000 },
    )
    .toBe(true);
}
