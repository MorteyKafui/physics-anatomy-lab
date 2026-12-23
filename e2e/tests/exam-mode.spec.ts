import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";
import { pickApparatus as pickLens } from "./lens-walk";
import { pickApparatus as pickMixtures } from "./mixtures-walk";
import { DIAGRAM, pickApparatus as pickCircuit, wire } from "./ohms-walk";

// Exam mode's own screens (ADR 0060): every exam in one place, the question beside the bench, the
// sheet for the precautions and part (b), and the script a candidate marks part (b) on.
test.describe.configure({ timeout: 90_000 });

const OHMS = `${WEB}/lab/ohms-law`;
const question = (page: Page) => page.getByRole("region", { name: "Question", exact: true });
const step = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Stages" })
    .getByRole("button", { name: new RegExp(`${name}$`) });
const partB = (page: Page) => page.getByRole("region", { name: "Part (b), beside a model answer" });
const sittings = (page: Page) => page.getByRole("region", { name: "Your exams" });

/** Lets every colour finish changing: half way through a press's fade, no pair of colours is real. */
const settled = (page: Page) =>
  page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity),
  );
const serious = async (page: Page) => {
  await settled(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function start(page: Page) {
  await page.goto(`${OHMS}/exam`);
  await page.getByRole("button", { name: "Start the clock" }).click();
  await expect(page.getByRole("timer", { name: "Exam clock" })).toBeVisible();
}
async function handIn(page: Page) {
  await page.getByRole("button", { name: "Hand in" }).click();
  await page
    .getByRole("dialog", { name: "Hand in now?" })
    .getByRole("button", { name: "Hand in" })
    .click();
  await expect(page.getByRole("region", { name: "Your marked script" })).toBeVisible();
}

test("every experiment's exam is on one page, found from the site's bar, and filtered by topic", async ({
  page,
}, info) => {
  await page.goto(`${WEB}/experiments`);
  if (info.project.name === "phone") await page.getByRole("button", { name: "Menu" }).click();
  await page
    .getByRole("navigation", { name: /^Main/ })
    .getByRole("link", { name: "Exam mode" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Exam mode" })).toBeVisible();
  const exams = page.getByRole("list", { name: "Exams" });
  // As many as there are experiments, whatever that is.
  const count = await exams.getByRole("listitem").count();
  await page.goto(`${WEB}/experiments`);
  await expect(
    page.getByRole("list", { name: "Every experiment" }).getByRole("listitem"),
  ).toHaveCount(count);

  await page.goto(`${WEB}/exam`);
  expect(await sideways(page)).toBe(0);
  expect(await serious(page)).toEqual([]);
  // A topic with no exam is not offered; one with an exam shows only its own.
  const topics = page.getByRole("group", { name: "Filter by topic" });
  await expect(topics.getByRole("button", { name: /^Modern physics/ })).toHaveCount(0);
  await topics.getByRole("button", { name: /^Electricity/ }).click();
  await expect(exams.getByRole("listitem")).toHaveCount(1);
  await exams.getByRole("link", { name: /Ohm's law/ }).click();
  await expect(page).toHaveURL(`${OHMS}/exam`);

  // From one exam to another without going back.
  await page
    .getByRole("navigation", { name: "Choose an exam" })
    .getByRole("link", { name: "Simple pendulum" })
    .click();
  await expect(page).toHaveURL(`${WEB}/lab/simple-pendulum/exam`);
});

test("the question stands beside the bench at every step, and can be put away", async ({
  page,
}, info) => {
  await start(page);
  const button = page.getByRole("button", { name: "Question", exact: true });
  // Out of the way until asked for on a small screen; beside the bench where there is room.
  if ((page.viewportSize()?.width ?? 0) < 1280) {
    await expect(question(page)).toHaveCount(0);
    await button.click();
  }
  await expect(question(page)).toContainText("Find the emf and the internal resistance");
  await expect(question(page)).toContainText("PJ = 40, 50, 60, 70, 80 cm");
  if (info.project.name !== "phone") {
    const [q, bench] = [
      (await question(page).boundingBox())!,
      (await page.locator('[data-tour="bench"]').boundingBox())!,
    ];
    expect(q.x + q.width).toBeLessThanOrEqual(bench.x + 1);
    expect(bench.width).toBeGreaterThan(480);
  }
  expect(await sideways(page)).toBe(0);
  await step(page, "Part \\(b\\)").click();
  await expect(question(page)).toBeVisible();
  await button.click();
  await expect(question(page)).toHaveCount(0);
  // Nothing explains, checks or notes: those steps are not in an exam.
  await expect(step(page, "Introduction")).toHaveCount(0);
  await expect(step(page, "Your notes")).toHaveCount(0);
});

test("part (b) can be answered at any time, is kept, and is marked by the candidate beside a model answer", async ({
  page,
}) => {
  await start(page);
  // Before a part is on the bench: the sheet is always open, as the paper would be.
  await step(page, "Part \\(b\\)").click();
  const first = page.getByRole("textbox", { name: "Precaution 1" });
  await first.fill("I opened the key between readings,\nso the cells did not run down.");
  await page
    .getByRole("textbox", { name: "Precaution 2" })
    .fill("I read each meter with my eye square to its scale.");
  const answer = page.getByRole("textbox", { name: "Your answer to question 1" });
  await answer.fill("Lost volts are 1.34 V, so r = 1.5 Ω.");
  await answer.blur();
  await expect(page.locator("[data-exam-answers]").getByText("Saved.")).toHaveCount(2);
  expect(await serious(page)).toEqual([]);

  // The bench is where it was left, and what was written is still there after a reload.
  await step(page, "Build").click();
  await expect(page.locator("[data-exam-answers]")).toHaveCount(0);
  await page.reload();
  await step(page, "Part \\(b\\)").click();
  await expect(answer).toHaveValue("Lost volts are 1.34 V, so r = 1.5 Ω.");
  // One precaution is one line, however it was typed.
  await expect(first).toHaveValue(
    "I opened the key between readings, so the cells did not run down.",
  );

  await handIn(page);
  const script = page.getByRole("region", { name: "Your marked script" });
  // The two precautions are the only marks: part (b) adds nothing to them.
  await expect(script).toContainText(/Your mark\s*2\s*\/ 25/);
  await expect(partB(page)).toContainText("Lost volts are 1.34 V, so r = 1.5 Ω.");
  await expect(partB(page)).toContainText("You left this one blank.");
  await expect(partB(page)).toContainText("Model answer");
  const had = partB(page).getByRole("button", { name: "I had this" });
  const missed = partB(page).getByRole("button", { name: "I missed it" });
  await had.first().click();
  await missed.nth(1).click();
  await missed.nth(2).click();
  await expect(partB(page)).toContainText("You had 1 of 3.");
  await expect(script).toContainText(/Your mark\s*2\s*\/ 25/);
  expect(await serious(page)).toEqual([]);
  expect(await sideways(page)).toBe(0);

  await page.reload();
  await expect(had.first()).toHaveAttribute("aria-pressed", "true");
  await expect(partB(page)).toContainText("You had 1 of 3.");

  // The script is in: the lab shows what was written, and takes no more.
  await page.goto(OHMS);
  await step(page, "Part \\(b\\)").click();
  await expect(answer).not.toBeEditable();
});

test("each sitting is kept with its mark, and an earlier script can be opened again", async ({
  page,
}) => {
  await start(page);
  await handIn(page);
  await expect(sittings(page).locator("[data-sitting]")).toHaveCount(1);
  await expect(sittings(page)).toContainText("Shown here");
  // Nothing earned marks: the way on is practice, with help.
  await expect(page.getByRole("region", { name: "What to do next" })).toContainText(
    "Go through the experiment in practice first",
  );

  await page.getByRole("button", { name: "Sit it again" }).click();
  await page.getByRole("button", { name: "Start the clock" }).click();
  await step(page, "Part \\(b\\)").click();
  await page.getByRole("textbox", { name: "Precaution 1" }).fill("I opened the key each time.");
  await page.getByRole("textbox", { name: "Precaution 1" }).blur();
  await handIn(page);
  const rows = sittings(page).locator("[data-sitting]");
  await expect(rows).toHaveCount(2);
  // Newest first.
  await expect(rows.first()).toContainText("1 / 25");
  await expect(rows.nth(1)).toContainText("0 / 25");
  const script = page.getByRole("region", { name: "Your marked script" });
  await rows
    .nth(1)
    .getByRole("button", { name: /^See the script/ })
    .click();
  await expect(script).toContainText(/Your mark\s*0\s*\/ 25/);
  await rows
    .first()
    .getByRole("button", { name: /^See the script/ })
    .click();
  await expect(script).toContainText(/Your mark\s*1\s*\/ 25/);

  // What lost most is where practice pays; it goes to practice, and the exam is kept.
  await page.getByRole("button", { name: "Practise: Tabulate" }).click();
  await expect(page).toHaveURL(new RegExp(`${OHMS}`));
  await expect(page.getByRole("timer", { name: "Exam clock" })).toHaveCount(0);
  await expect(page.getByText(/^Step 1 of 8 · Introduction$/)).toBeAttached();
  await page.goto(`${OHMS}/exam`);
  await expect(page.getByRole("button", { name: "Start the clock" })).toBeVisible();
  await expect(sittings(page).locator("[data-sitting]")).toHaveCount(2);
});

// "Tips, formulas and checks are off until you hand in": what is right or wrong is what is marked.
test.describe("an exam gives nothing away", () => {
  const sit = async (page: Page, id: string) => {
    await page.goto(`${WEB}/lab/${id}/exam`);
    await page.getByRole("button", { name: "Start the clock" }).click();
    await expect(page.getByRole("timer", { name: "Exam clock" })).toBeVisible();
  };
  const nothingTicked = async (page: Page) => {
    await expect(page.locator("[data-check]")).toHaveCount(0);
    await expect(page.locator("[data-next-step], [data-next-reading]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Fix it for me" })).toHaveCount(0);
  };

  test("a circuit wired as the diagram shows is not said to be right", async ({ page }) => {
    await sit(page, "ohms-law");
    await pickCircuit(page);
    await wire(page, DIAGRAM);
    await nothingTicked(page);
    await expect(page.getByText(/leads joined|matches the diagram/)).toHaveCount(0);
  });

  test("a blurred image, off the axis, is read without a word", async ({ page }) => {
    await sit(page, "converging-lens");
    await pickLens(page, "screen");
    await nothingTicked(page);
    await page.getByRole("button", { name: "Finish building" }).click();
    await page.getByRole("button", { name: "Take this reading" }).click();
    await expect(page.locator("[data-readings-table] tbody tr")).toHaveCount(1);
    await nothingTicked(page);
    await expect(page.getByText(/image is (blurred|sharp)|taken as sharp|on one axis/)).toHaveCount(
      0,
    );
  });

  test("pins with parallax left are read without a word", async ({ page }) => {
    await sit(page, "converging-lens-pins");
    await pickLens(page, "pins");
    await nothingTicked(page);
    await expect(page.locator("[data-parallax]")).toHaveCount(0);
    await page.getByRole("button", { name: "Finish building" }).click();
    await page.getByRole("button", { name: "Take this reading" }).click();
    await expect(page.locator("[data-readings-table] tbody tr")).toHaveCount(1);
    await expect(page.locator("[data-parallax]")).toHaveCount(0);
    await expect(page.getByText(/There is still parallax|The tips are not level/)).toHaveCount(0);
  });

  for (const [id, method] of [
    ["method-of-mixtures", "water"],
    ["method-of-mixtures-solid", "solid"],
  ] as const)
    test(`the calorimeter is not checked for ${id}`, async ({ page }) => {
      await sit(page, id);
      await pickMixtures(page, method);
      await nothingTicked(page);
      await expect(page.getByText(/and the lid is on/)).toHaveCount(0);
    });
});
