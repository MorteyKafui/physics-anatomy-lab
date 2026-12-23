import {
  resonantLength,
  sonometerWireById,
  tensionFromLoad,
  waveSpeed,
  wireLinearDensity,
} from "@pa/physics";
import { expect, test } from "@playwright/test";
import { WEB } from "../playwright.config";
import { box, found, more, onDevice, openSim, reading, readout, said, tool, type } from "./sims";

// The vibrating string on the shared simulation screen (redesign/sims.html, ADR 0061). Every
// number the test expects comes from the model, as the screen's do.
const SIM = `${WEB}/simulations/vibrating-string`;
const wire = sonometerWireById("steel-30")!;
const speed = (load: number) =>
  waveSpeed(tensionFromLoad(load, 9.80665, 0.005)!, wireLinearDensity(wire))!;
const cm = (m: number) => (Math.round(m * 1000) / 10).toFixed(1);
/** The length in tune with the 256 Hz fork at the opening load. */
const TUNED = cm(resonantLength(256, speed(2.5), 1)!);

const desktop = (name: string) => name === "desktop";

test.beforeEach(async ({ page }) => {
  await openSim(page, "vibrating-string");
  await expect(page.getByRole("heading", { level: 1, name: /Vibrating string/ })).toBeVisible();
});

test("opens on a question, with the note to watch and every reading from the model", async ({
  page,
}) => {
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("What sets a string's note?");
  const v = speed(2.5);
  await expect(page.locator("[data-watch]")).toContainText((v / 1.2).toFixed(0));
  await more(page, "readings");
  await expect(reading(page, "speed")).toHaveText(`${v.toFixed(1)} m/s`);
  await expect(reading(page, "f1")).toHaveText(`${(v / 1.2).toFixed(1)} Hz`);
  await expect(reading(page, "lambda")).toHaveText("1.200 m");
  await expect(reading(page, "match")).toHaveText("Not in resonance");
  await expect(readout(page)).toHaveText("l 60.0 cm · fork 256 Hz");
});

test("things to find come one at a time: the fork's note, then half the length", async ({
  page,
}) => {
  const card = page.getByRole("region", { name: "Try this" });
  await expect(card).toContainText("0 of 4 found");
  await expect(card).toContainText("the same note as the 256 Hz fork");
  await type(page, "length", TUNED);
  await expect(found(page, "match")).toContainText("You found it. The wire sounds 256 Hz");
  await expect(card).toContainText("Now halve the length");
  await type(page, "length", (Number(TUNED) / 2).toFixed(1));
  await expect(found(page, "half")).toContainText("half the length, twice the note");
  await expect(card).toContainText("2 of 4 found");
  // Then the load, four times as big, and the wire in two loops.
  await type(page, "load", "1");
  await type(page, "load", "4");
  await expect(found(page, "load4")).toContainText("The note went up 2.00 times");
  await type(page, "load", "1");
  await type(page, "length", cm(resonantLength(256, speed(1), 2)!));
  await expect(found(page, "loops")).toBeVisible();
  await expect(card).toContainText("You found them all");
});

test("striking the fork at resonance throws the rider off", async ({ page }) => {
  await type(page, "length", TUNED);
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(said(page)).toHaveText(
    `The rider is thrown off: resonance at l = ${TUNED} cm with the 256 Hz fork.`,
  );
});

test("a fork's note can be typed, or picked from the school set", async ({ page }) => {
  const set = page.getByRole("group", { name: "The school set of forks" });
  await set.getByRole("button", { name: "512" }).click();
  await expect(box(page, "fork")).toHaveValue("512.0");
  await expect(set.getByRole("button", { name: "512" })).toHaveAttribute("aria-pressed", "true");
  await type(page, "fork", "440");
  await expect(box(page, "fork")).toHaveValue("440.0");
  await type(page, "length", cm(resonantLength(440, speed(2.5), 1)!));
  await more(page, "readings");
  await expect(reading(page, "match")).toHaveText("In resonance: the rider jumps");
});

test("the ± buttons, the slider's keys and the apparatus's keys move the bridge", async ({
  page,
}) => {
  const length = page.locator('[data-control="length"]');
  const value = box(page, "length");
  await length.getByRole("button", { name: "More by 0.1 cm" }).click();
  await expect(value).toHaveValue("60.1");
  await length.getByRole("button", { name: "Less by 1 cm" }).click();
  await expect(value).toHaveValue("59.1");
  const slider = page.getByRole("slider", { name: "Length between the bridges, l" });
  await slider.focus();
  await slider.press("Shift+ArrowRight");
  await expect(value).toHaveValue("60.1");
  const apparatus = page.getByRole("slider", { name: /^Sonometer/ });
  await apparatus.focus();
  await apparatus.press("ArrowLeft");
  await expect(value).toHaveValue("60.0");
  await apparatus.press("Shift+ArrowRight");
  await expect(value).toHaveValue("61.0");
  await expect(page).toHaveURL(/l=61\.0/);
});

test("Record this drops points on the graph, which stay when the wire changes", async ({
  page,
}) => {
  const graph = page.getByRole("region", { name: "Graph" });
  await expect(graph).toContainText("The wire's note against its length");
  await tool(page, "Record this").click();
  await expect(said(page)).toHaveText("Recorded: l 60.0 cm · fork 256 Hz.");
  await type(page, "length", "30");
  await tool(page, "Record this").click();
  // The same set-up is not recorded twice.
  await tool(page, "Record this").click();
  await expect(graph.locator(".kept[data-here]")).toHaveCount(2);
  await page.getByRole("button", { name: "32 SWG" }).click();
  // Another wire has another line: the old points stay, hollow.
  await expect(graph.locator(".kept")).toHaveCount(2);
  await expect(graph.locator(".kept[data-here]")).toHaveCount(0);
  // Against 1/l the same points lie on a straight line.
  await graph.getByRole("button", { name: "Against 1/l" }).click();
  await expect(graph).toContainText("f₁ against 1/l, for this wire and load");
  await expect(graph.locator(".kept")).toHaveCount(2);
  await graph.getByRole("button", { name: "Clear the points" }).click();
  await expect(graph.locator(".kept")).toHaveCount(0);
});

test("a share link opens on its set-up; nonsense in it is refused", async ({ page }) => {
  await page.goto(`${SIM}?load=4.0&l=55.5&wire=steel-32&fork=384`);
  await expect(box(page, "load")).toHaveValue("4.00");
  await expect(box(page, "length")).toHaveValue("55.5");
  await expect(page.getByRole("button", { name: "32 SWG" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.goto(`${SIM}?load=99&l=-4&wire=lead&fork=x`);
  await expect(box(page, "load")).toHaveValue("5.00");
  await expect(box(page, "length")).toHaveValue("10.0");
  await expect(box(page, "fork")).toHaveValue("256.0");
  await expect(page.getByRole("button", { name: "30 SWG" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("reset goes back to the starting set-up", async ({ page }) => {
  await page.getByRole("button", { name: "More by 1 kg" }).click();
  await tool(page, "Record this").click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(box(page, "load")).toHaveValue("2.50");
  await expect(page.locator(".sim-graph .kept")).toHaveCount(0);
});

test("the layers, the two waves and the legend show the hidden physics and the parts", async ({
  page,
}) => {
  await type(page, "length", TUNED);
  await tool(page, "Two waves").click();
  await expect(tool(page, "Two waves")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(page.locator(".sn-run")).toHaveCount(2);
  await more(page, "see");
  await page.getByRole("checkbox", { name: "Labels on the parts" }).check();
  await expect(page.locator(".sn-overlay .sn-letter")).toHaveCount(9);
  const part = page.getByRole("button", { name: "C Movable bridge" });
  await part.click();
  await expect(part).toHaveAttribute("aria-pressed", "true");
  // Both drawings (the still one and the moving parts over it) dim everything but the part.
  await expect(page.locator("svg.sn-svg[data-pick='mover']")).toHaveCount(2);
});

test("time runs at real time, a hundredth or a thousandth, and pauses", async ({ page }) => {
  const time = page.getByRole("group", { name: "Speed of time" });
  await expect(time.getByRole("button", { name: "1000× slower" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await time.getByRole("button", { name: "Real time" }).click();
  await expect(time.getByRole("button", { name: "Real time" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(time).toContainText("At real time the wire blurs");
  await time.getByRole("button", { name: "Pause" }).click();
  await expect(time.getByRole("button", { name: "Play" })).toBeVisible();
});

test("a snapshot downloads a picture of the apparatus", async ({ page }, info) => {
  test.skip(!desktop(info.project.name), "The download is the same on a phone");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Snapshot" }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^vibrating-string-.*\.png$/);
});

test("on a phone the apparatus stays in view while the controls are worked", async ({
  page,
}, info) => {
  test.skip(desktop(info.project.name), "Phone only");
  await page.locator('[data-control="fork"]').scrollIntoViewIfNeeded();
  const slider = page.locator('[data-control="fork"] input[type="range"]');
  await slider.scrollIntoViewIfNeeded();
  await expect(page.getByRole("slider", { name: /^Sonometer/ })).toBeInViewport();
  await expect(slider).toBeInViewport();
  // Nothing on the page is wider than the phone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test("with reduced motion the apparatus is drawn still", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await openSim(page, "vibrating-string", `?l=${TUNED}`);
  await expect(page.getByText("Your device asks for reduced motion")).toBeVisible();
  await expect(box(page, "length")).toHaveValue(TUNED);
  await page.getByRole("button", { name: "Strike the fork" }).click();
  // The still frame shows the rider already off at resonance.
  await expect(said(page)).toContainText("The rider is thrown off");
  await context.close();
});

test("after one visit it works with no connection, and so does its shelf", async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await onDevice(page, "vibrating-string");
  // The shelf opens another that is kept: it was opened once before.
  await page.goto(`${WEB}/simulations/helmholtz-resonator`);
  await onDevice(page, "helmholtz-resonator");
  await page.goBack();
  await context.setOffline(true);
  await page.reload();
  await type(page, "length", TUNED);
  await page.getByRole("button", { name: "Strike the fork" }).click();
  await expect(said(page)).toContainText("The rider is thrown off");
  await page.getByRole("button", { name: "Vibrating string", exact: true }).click();
  const shelf = page.getByRole("dialog", { name: "Choose a simulation" });
  await shelf.getByRole("link", { name: /Singing flask/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Singing flask/ })).toBeVisible();
  await context.setOffline(false);
});
