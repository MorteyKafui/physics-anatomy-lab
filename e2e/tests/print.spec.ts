import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";

// Printing from the browser (apps/web print.css): only the sheet a student would hand in, whole.
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "Paper is the same size whatever the screen");
});

/** Open a finished attempt from the saved ones (ADR 0075), as if it had been done on this device. */
async function withFinished(page: Page, id: string) {
  const file = fileURLToPath(
    new URL(`../../apps/web/test/saved-attempts/${id}@1.0.0.json`, import.meta.url),
  );
  const saved = JSON.parse(readFileSync(file, "utf8")) as { attempt: { id: string }; events: [] };
  // The lab makes the database the first time it is opened.
  await page.goto(`${WEB}/lab/${id}`);
  await expect(page.getByText(/^Step 1 of 8/).first()).toBeVisible();
  await page.evaluate(
    ([id, { attempt, events }]) =>
      new Promise<void>((done, fail) => {
        const open = indexedDB.open("physics-anatomy");
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction(["attempts", "events"], "readwrite");
          tx.objectStore("attempts").put(attempt);
          for (const e of events) tx.objectStore("events").put(e);
          tx.onerror = () => fail(tx.error);
          tx.oncomplete = () => {
            open.result.close();
            localStorage.setItem(`pa:attempt:${id}`, attempt.id);
            done();
          };
        };
      }),
    [id, saved] as const,
  );
}

const step = (page: Page, name: string) =>
  page
    .getByRole("button", { name: new RegExp(`^\\d+ ${name}( Done)?$`) })
    .first()
    .click();

/** What would be on the paper: the words drawn, and what sticks out of the sheet's width. */
async function onPaper(page: Page) {
  await page.emulateMedia({ media: "print" });
  // A4 less the margins, at 96 dots to the inch.
  await page.setViewportSize({ width: 688, height: 996 });
  return page.evaluate(() => {
    const shown = [...document.body.querySelectorAll<HTMLElement>("*")].filter(
      (e) => e.getClientRects().length > 0,
    );
    const outside = shown.filter(
      (e) => !e.closest("[data-print]") && !e.querySelector("[data-print]"),
    );
    const sheet = document.querySelector("[data-print]")!;
    return {
      sheets: shown.filter((e) => e.matches("[data-print]")).length,
      outside: outside.map((e) => e.outerHTML.slice(0, 80)),
      buttons: [...sheet.querySelectorAll("button")].filter(
        (b) => !b.closest("th") && b.getClientRects().length > 0,
      ).length,
      // Parts of a drawing are clipped by the drawing itself.
      wide:
        Math.max(
          ...shown
            .filter((e) => !e.parentElement?.closest("svg"))
            .map((e) => e.getBoundingClientRect().right),
        ) > 690,
      colour: getComputedStyle(sheet).color,
    };
  });
}

const clean = { sheets: 1, outside: [], buttons: 0, wide: false, colour: "rgb(0, 0, 0)" };

/** How many sheets of A4 it takes. */
async function pages(page: Page) {
  const pdf = await page.pdf({ format: "A4", preferCSSPageSize: false });
  return pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)!.length;
}

for (const id of ["simple-pendulum", "ohms-law", "method-of-mixtures-solid"])
  test(`${id}: the report prints alone, in black on white`, async ({ page }) => {
    await withFinished(page, id);
    await page.goto(`${WEB}/lab/${id}/report`);
    await expect(page.locator("article[data-print] h2").first()).toBeVisible();
    expect(await onPaper(page)).toEqual(clean);
    expect(await pages(page)).toBeLessThanOrEqual(4);
  });

test("the table, the graph, Your notes and a figure each print alone, with their experiment", async ({
  page,
}) => {
  await withFinished(page, "simple-pendulum");
  for (const name of ["Tabulate", "Plot", "Your notes"]) {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.emulateMedia({ media: "screen" });
    await page.goto(`${WEB}/lab/simple-pendulum`);
    await step(page, name);
    await expect(page.locator("[data-print]")).toBeVisible();
    expect(await onPaper(page), name).toEqual(clean);
    expect(await pages(page), name).toBe(name === "Your notes" ? 2 : 1);
    // It says which experiment it belongs to.
    const title = await page.evaluate(
      () => getComputedStyle(document.querySelector("[data-print-title]")!, "::before").content,
    );
    expect(title).toContain("pendulum");
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ media: "screen" });
  await page.goto(`${WEB}/lab/simple-pendulum/notebook`);
  await expect(page.locator("figure[data-print]")).toBeVisible();
  expect(await onPaper(page)).toEqual(clean);
  expect(await pages(page)).toBe(1);
});

test("the revision sheet prints alone", async ({ page }) => {
  await page.goto(`${WEB}/lab/simple-pendulum/sheets`);
  await page.getByText("Revision sheet", { exact: false }).first().click();
  await expect(page.locator("article[data-print]")).toBeVisible();
  expect(await onPaper(page)).toEqual(clean);
  expect(await pages(page)).toBeLessThanOrEqual(3);
});

test("a marked exam script prints alone", async ({ page }) => {
  await page.goto(`${WEB}/lab/ohms-law/exam`);
  await page.getByRole("button", { name: "Start the clock" }).click();
  await page.getByRole("button", { name: "Hand in" }).click();
  await page
    .getByRole("dialog", { name: "Hand in now?" })
    .getByRole("button", { name: "Hand in" })
    .click();
  await expect(page.locator("section[data-print]")).toBeVisible();
  expect(await onPaper(page)).toEqual(clean);
  expect(await pages(page)).toBeLessThanOrEqual(4);
});

test("a public page still prints, whole", async ({ page }) => {
  await page.goto(`${WEB}/terms`);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("main")).toContainText("Republic of Ghana");
});
