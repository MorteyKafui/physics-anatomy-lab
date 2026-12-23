import { expect, test, type Page } from "@playwright/test";
import { WEB } from "../playwright.config";
import { setHelp, throughIntroduction } from "./room";
import { drawForMe } from "./desk";

/**
 * Walking the lab from Build, its first step, onwards, shared by the specs that need a run in a given state.
 * Each step is taken the way a student takes it, with the fake clock so passes are exact.
 */

export const LAB = `${WEB}/lab/simple-pendulum`;

export const BUILD_ORDER = [
  ["Base plate", "Put the base plate on the bench"],
  ["Retort stand rod", "Put the retort stand rod into the base plate"],
  ["Boss and clamp", "Put the boss and clamp on the rod"],
  ["Split cork", "Put the split cork in the clamp jaw"],
  ["Thread", "Put the thread in the split cork"],
  ["Bob", "Put the bob on the end of the thread"],
  ["Stopwatch", "Put the stopwatch on the bench beside the stand"],
] as const;

/** The parts the pendulum needs, as the shelf names them (data-shelf). */
export const SHELF_PARTS = ["base", "rod", "clamp", "cork", "thread", "bob", "watch"] as const;

/** Pick every part the practical needs from the shelf, and go on to building. */
export async function pickApparatus(page: Page) {
  for (const p of SHELF_PARTS) await page.locator(`button[data-shelf="${p}"]`).click();
  await page.getByRole("button", { name: "Continue to building" }).click();
}

/**
 * From a fresh attempt's Introduction, through the apparatus shelf, to building at the parts tray.
 */
export async function pastIntro(page: Page) {
  await throughIntroduction(page);
  await pickApparatus(page);
  await expect(page.getByRole("heading", { name: "Set up the pendulum" })).toBeVisible();
}

/** From Finish building on to Measure, whether or not the coach found something in the set-up. */
export async function onToMeasure(page: Page) {
  const measuring = page.getByRole("heading", { name: "Time 20 oscillations" });
  const carryOn = page.getByRole("button", { name: "Carry on as it is" });
  await expect(async () => {
    if (await carryOn.isVisible()) await carryOn.click({ timeout: 1_000 });
    await expect(measuring).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await skipDrill(page);
}

/** Before the first reading the lab offers a short skill drill; the walks skip it. */
export async function skipDrill(page: Page) {
  const skip = page.getByRole("button", { name: "Skip the practice" });
  const start = page.getByRole("button", { name: "Start", exact: true });
  // The drill loads with its step: wait for it or for the stopwatch, whichever comes.
  await expect(skip.or(start).first()).toBeVisible();
  if (await skip.isVisible()) await skip.click();
  await expect(start).toBeVisible();
}

/** Open a fresh attempt and walk past the Introduction to Build, at the parts tray. */
export async function toBuild(page: Page) {
  // A fake clock: the bench only moves when the test says, so "the same pass" is exact.
  await page.clock.install();
  await page.goto(LAB);
  await pastIntro(page);
}

export const tray = (page: Page) => page.getByRole("region", { name: "Parts tray" });
export const trayPart = (page: Page, part: string) =>
  tray(page).getByRole("button", { name: new RegExp(`^${part}`) });

/** Pick a part from the tray and choose its slot, as a tap or a keyboard user would. */
export async function put(page: Page, part: string, slot: string) {
  await trayPart(page, part).click();
  await page.getByRole("button", { name: slot }).click();
}

/** Build the bench the right way round and walk on to Measure. */
export async function toMeasure(page: Page) {
  await toBuild(page);
  for (const [part, slot] of BUILD_ORDER) await put(page, part, slot);
  await page.getByRole("button", { name: "Finish building" }).click();
  await onToMeasure(page);
  await expect(page.getByRole("heading", { name: "Time 20 oscillations" })).toBeVisible();
}

/** Start the stopwatch and count the starting pass as "one" (the plan's off-track mistake). */
export async function timeCountingFromOne(page: Page) {
  // Stop time between Start and the first Count, so they fall on exactly the same pass.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Count a pass" }).click();
  await page.clock.runFor(2000);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
}

/** Time 20 oscillations that take `seconds` on the fake clock. */
export async function timeFor(page: Page, seconds: number) {
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.runFor(seconds * 1000);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
}

/** The precise length control (PreciseControl board): l in centimetres, read on the metre rule. */
export const lengthBox = (page: Page) =>
  page.getByRole("textbox", { name: "Length l, read on the metre rule" });

/** Type a length, as a student does: the value in centimetres, then Enter. */
export async function setLengthCm(page: Page, cm: number) {
  await lengthBox(page).fill(String(cm));
  await lengthBox(page).press("Enter");
  await expect(lengthBox(page)).toHaveValue(cm.toFixed(1));
}

/** Measure twice at 0.800 m and twice at 0.850 m, then go on to Tabulate. */
export async function toTabulate(page: Page) {
  await toMeasure(page);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3000));
  await timeFor(page, 2);
  await timeFor(page, 2);
  await setLengthCm(page, 85);
  await timeFor(page, 2.2);
  await timeFor(page, 2.2);
  await page.getByRole("button", { name: "Finish measuring" }).click();
  await expect(page.getByText("Step 4 of 8 · Tabulate")).toBeVisible();
}

export const results = (page: Page) => page.getByRole("region", { name: "Results table" });
export const cell = (page: Page, row: number, head: string) =>
  results(page).getByRole("textbox", { name: `Row ${row}, ${head}`, exact: true });

/** The help level is chosen on the desktop header; the phone keeps the default (Auto). */
export async function chooseHelp(page: Page, level: "Auto" | "Check my work" | "On my own") {
  test.skip(test.info().project.name === "phone", "The help level is set on desktop");
  await setHelp(page, level);
}

/** From Tabulate: the standard table filled with the readings, then on to Plot. */
export async function tabulateToPlot(page: Page) {
  await results(page).getByRole("button", { name: "Standard" }).click();
  await results(page).getByRole("button", { name: "Fill in my readings" }).click();
  // The readings are saved before the table shows them: wait for them, as a student would.
  await expect(cell(page, 1, "t₁/s")).toHaveValue(/^\d+\.\d{2}$/);
  await page.getByRole("button", { name: "Finish tabulating" }).click();
  // The coach may have advice on the table (too few lengths, say) or not.
  const carryOn = page.getByRole("button", { name: "Carry on as it is" });
  const plot = page.getByText("Step 5 of 8 · Plot");
  await expect(carryOn.or(plot)).toBeVisible();
  if (await carryOn.isVisible()) await carryOn.click();
  await expect(plot).toBeVisible();
}

/**
 * Have the graph drawn, finish plotting and arrive at Analyse. The coach may have advice on the graph or not: wait for
 * one or the other (an instant isVisible() check would race the coach), then carry on past it.
 */
export async function finishPlotting(page: Page) {
  await drawForMe(page);
  await page.getByRole("button", { name: "Finish plotting" }).click();
  const carryOn = page.getByRole("button", { name: "Carry on as it is" });
  const analyse = page.getByText("Step 6 of 8 · Analyse");
  await expect(carryOn.or(analyse)).toBeVisible();
  if (await carryOn.isVisible()) await carryOn.click();
  await expect(analyse).toBeVisible();
}

/** From Plot, through Analyse at Auto, so the slope and g are worked out from the readings, to Your notes. */
export async function plotToConclude(page: Page) {
  await finishPlotting(page);
  await page.getByRole("button", { name: "Finish analysing" }).click();
  await expect(page.getByText("Step 7 of 8 · Your notes")).toBeVisible();
  await expect(page.locator('[data-note="result"]')).toBeVisible();
  // Reading the notes is saved a moment after they show, with nothing on the screen to say so. A
  // test that opens another page before then leaves it unsaved, and finds Review still locked.
  await expect
    .poll(async () => (await savedEvents(page)).map((e) => e.kind))
    .toContain("accepted-value.reveal");
}

/** Every event saved on this device, in the order it was recorded in its run. */
export const savedEvents = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ kind: string; attemptId: string; seq: number; at: number }[]>(
        (resolve, reject) => {
          const opening = indexedDB.open("physics-anatomy");
          opening.onerror = () => reject(opening.error);
          opening.onsuccess = () => {
            const db = opening.result;
            const all = db.transaction("events").objectStore("events").getAll();
            all.onerror = () => reject(all.error);
            all.onsuccess = () => {
              db.close();
              resolve(all.result.sort((a, b) => a.seq - b.seq));
            };
          };
        },
      ),
  );
