import { readFile } from "node:fs/promises";

import AxeBuilder from "@axe-core/playwright";
import { pendulumSheet } from "@pa/experiments";
import { expect, test, type Page } from "@playwright/test";

import { LAB, toMeasure } from "./walk";

const SHEETS = `${LAB}/sheets`;

async function download(page: Page, name: string, made: string) {
  await page.getByRole("radio", { name: new RegExp(`^${name}`) }).check();
  const button = page.getByRole("button", { name: `Download ${name} (PDF)` });
  // The sheet is drawn on this device first; the button waits for it.
  await expect(button).toBeEnabled({ timeout: 20_000 });
  await expect(
    page.getByRole("region", { name: "Sheet preview" }).locator("object"),
  ).toHaveAttribute("title", `${name}, as it prints`);
  // The message shows for 6 s from the click, and saving the file can take longer on a busy machine
  // (9.8 s, measured on 22 December 2026): look for it as the file downloads, not after.
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    expect(page.getByRole("status").filter({ hasText: made })).toBeVisible(),
    button.click(),
  ]);
  return {
    name: file.suggestedFilename(),
    raw: (await readFile((await file.path())!)).toString("latin1"),
  };
}

/** Pages in a PDF written without object streams: one /Type /Page object each. */
const pages = (raw: string) => (raw.match(/\/Type \/Page\b(?!s)/g) ?? []).length;

test("the lab's explanation links to the print sheets", async ({ page }) => {
  await page.goto(LAB);
  await page.getByRole("tab", { name: "Explanation" }).click();
  await page.getByRole("link", { name: "Print sheets for this experiment" }).click();
  // This checks where the link goes, not how fast: the budgets in performance.spec.ts time pages.
  // Every page renders on its request (ADR 0046), so with several browsers on one local server
  // the move to the sheets took 4 to 10.5 s (40 runs, six workers), always arriving; the default
  // 5 s failed some of them. Measured on 17 December 2026.
  await expect(page).toHaveURL(SHEETS, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Print sheets" })).toBeVisible();
});

test("the poster, the explained drawing and the explainer download as PDFs with real text", async ({
  page,
}) => {
  // Three PDFs are made on the device, about 20 to 30 s on the build machine; more under load.
  test.setTimeout(60_000);
  await page.goto(SHEETS);

  const poster = await download(page, "Poster", "Poster downloaded as PDF, 1 page.");
  expect(poster.name).toBe("simple-pendulum-poster-a4.pdf");
  expect(poster.raw.startsWith("%PDF-")).toBe(true);
  expect(poster.raw).toContain("/FontFile2");
  expect(poster.raw).toContain("/ToUnicode");
  expect(pages(poster.raw)).toBe(1);

  const drawing = await download(
    page,
    "Explained drawing",
    "Explained drawing downloaded as PDF, 1 page.",
  );
  expect(drawing.name).toBe("simple-pendulum-drawing-a4.pdf");
  expect(pages(drawing.raw)).toBe(1);

  await page.getByLabel("Paper").selectOption("letter");
  const explainer = await download(page, "Explainer", "Explainer downloaded as PDF, 2 pages.");
  expect(explainer.name).toBe("simple-pendulum-explainer-letter.pdf");
  expect(pages(explainer.raw)).toBe(2);
  // US Letter is 612 × 792 points.
  expect(explainer.raw).toMatch(/\/MediaBox \[ ?0 0 612 792 ?\]/);
});

/** The practicals whose print sheets have a revision sheet: every one in the lab. */
const PRACTICALS = [
  "simple-pendulum",
  "ohms-law",
  "converging-lens",
  "converging-lens-pins",
  "method-of-mixtures",
  "method-of-mixtures-solid",
];

for (const id of PRACTICALS)
  test(`${id}: the revision sheet shows its table and prints as one page`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto(`${LAB.replace("simple-pendulum", id)}/sheets`);
    await page.getByRole("radio", { name: /^Revision sheet/ }).check();
    const sheet = page.getByRole("article", { name: /, revision sheet$/ });
    for (const name of ["The formula", "What to plot", "Numbers to remember", "Sources of error"])
      await expect(sheet.getByRole("heading", { name })).toBeVisible();
    const links = sheet.getByRole("link", { name: /^See it/ });
    const n = await links.count();
    expect(n).toBeGreaterThanOrEqual(4);
    for (const link of await links.all())
      await expect(link).toHaveAttribute("href", new RegExp(`^/lab/${id}\\?step=[a-z]+$`));

    const button = page.getByRole("button", { name: "Download Revision sheet (PDF)" });
    await expect(button).toBeEnabled({ timeout: 30_000 });
    const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
    expect(file.suggestedFilename()).toBe(`${id}-revision-a4.pdf`);
    const raw = (await readFile((await file.path())!)).toString("latin1");
    expect(pages(raw)).toBe(1);
    expect(raw.match(/\/Subtype \/Link\b/g) ?? []).toHaveLength(n);
    expect(raw).toContain(`/lab/${id}?step=measure`);
  });

test("See it opens the lab, and says so when the step is not reached yet", async ({ page }) => {
  await page.goto(SHEETS);
  await page.getByRole("radio", { name: /^Revision sheet/ }).check();
  await page
    .getByRole("link", { name: /^See it.*Measure/ })
    .first()
    .click();
  // A new student is on Introduction: Measure opens once they reach it, and the address is the lab's.
  await expect(
    page.getByRole("status").filter({ hasText: "Measure opens once you reach it." }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page).toHaveURL(LAB);
});

test("a link to a step the student has reached opens the lab there", async ({ page }) => {
  await toMeasure(page);
  await page.goto(`${LAB}?step=build`);
  await expect(page.getByText("Step 2 of 8")).toBeVisible({ timeout: 20_000 });
  await expect(page).toHaveURL(LAB);
});

test("the revision sheet has no serious accessibility issues", async ({ page }) => {
  await page.goto(SHEETS);
  await page.getByRole("radio", { name: /^Revision sheet/ }).check();
  await expect(page.getByRole("article")).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`),
  ).toEqual([]);
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sideways).toBe(0);
});

test("the Download button is at full strength the moment it can be pressed", async ({ page }) => {
  // It once faded up from its disabled look, too faint to read for part of a second.
  await page.addInitScript(() => {
    const seen: number[] = [];
    (window as unknown as { seen: number[] }).seen = seen;
    const look = () => {
      for (const b of document.querySelectorAll<HTMLButtonElement>("main button"))
        if (!b.disabled && b.textContent?.startsWith("Download"))
          seen.push(Number(getComputedStyle(b).opacity));
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto(SHEETS);
  await expect(page.getByRole("button", { name: /^Download/ })).toBeEnabled({ timeout: 30_000 });
  await page.waitForTimeout(400);
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  expect(seen.length).toBeGreaterThan(0);
  expect(Math.min(...seen)).toBe(1);
});

test("the sheets' numbers are the physics package's", async () => {
  // The sheet prints these; they come from packages/experiments, never typed in (rule 1).
  const sheet = pendulumSheet(9.81);
  expect(sheet.period.toPrecision(3)).toBe("1.80");
  expect(sheet.slope.toPrecision(3)).toBe("4.03");
  expect(Math.round(sheet.countFromOne)).toBe(11);
});

test("the print sheets page has no serious accessibility issues", async ({ page }) => {
  await page.goto(SHEETS);
  await expect(page.getByRole("button", { name: "Download Poster (PDF)" })).toBeEnabled({
    timeout: 20_000,
  });
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`),
  ).toEqual([]);
});

test("no sideways scrolling at phone width on the print sheets", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Phone layout");
  await page.goto(SHEETS);
  await expect(page.getByRole("button", { name: "Download Poster (PDF)" })).toBeEnabled({
    timeout: 20_000,
  });
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sideways).toBe(0);
});
