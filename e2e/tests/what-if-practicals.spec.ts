// What if in every practical other than the pendulum (FixExperiment board). Offline and signed out:
// every number the panel shows comes from the practical's model, so the expected values here come
// from that model too.
import AxeBuilder from "@axe-core/playwright";
import { whatIfModelFor, type WhatIfQuantity, type WhatIfSet } from "@pa/experiments";
import { expect, test } from "@playwright/test";

import { WEB } from "../playwright.config";

const shown = (q: WhatIfQuantity) =>
  q.value === undefined ? "–" : `${q.value.toFixed(q.digits)}${q.unit ? ` ${q.unit}` : ""}`;

/** Each practical, the control to change, its new value, and how it is changed. */
const CASES: {
  id: string;
  control: string;
  change: { slider: RegExp; value: number } | { radio: string; value: number };
}[] = [
  { id: "ohms-law", control: "r", change: { slider: /^Their internal resistance/, value: 3 } },
  { id: "converging-lens", control: "u", change: { slider: /^Object distance/, value: 20 } },
  { id: "converging-lens-pins", control: "f", change: { radio: "f = 10 cm", value: 10 } },
  { id: "method-of-mixtures", control: "V", change: { slider: /^Cold water/, value: 100 } },
  { id: "method-of-mixtures-solid", control: "c", change: { radio: "Aluminium", value: 900 } },
];

for (const c of CASES) {
  test(`${c.id}: What if predicts with the practical's model, and passes axe`, async ({ page }) => {
    const model = whatIfModelFor(c.id)!;
    await page.goto(`${WEB}/lab/${c.id}`);
    await page.getByRole("button", { name: "What if" }).filter({ visible: true }).click();
    const panel = page.getByRole("dialog", { name: "What if" });
    await expect(panel).toBeVisible();

    // As set, the practical's own set-up and the what if agree.
    const first = model.predict(model.asSet).quantities[0]!;
    const predicts = panel.locator('[aria-live="polite"]');
    await expect(predicts.getByText(shown(first), { exact: true })).toHaveCount(2);

    // Change one thing: the what if column follows the model.
    if ("slider" in c.change)
      await panel.getByRole("slider", { name: c.change.slider }).fill(String(c.change.value));
    else await panel.getByRole("radio", { name: c.change.radio }).click();
    const set: WhatIfSet = { ...model.asSet, [c.control]: c.change.value };
    const after = model.predict(set).quantities[0]!;
    await expect(predicts.getByText(shown(after), { exact: true }).first()).toBeVisible();

    expect(
      (await new AxeBuilder({ page }).include('[role="dialog"]').analyze()).violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      ),
    ).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });
}

/** What each bar says once the changed scenario is on the bench. */
const BAR: Record<string, string> = {
  "ohms-law": "3.0 Ω",
  "converging-lens": "20.0 cm",
  "converging-lens-pins": "f = 10 cm",
  "method-of-mixtures": "100 cm³",
  "method-of-mixtures-solid": "Aluminium",
};

for (const c of CASES) {
  test(`${c.id}: the scenario opens on the bench, not marked, and practice comes back`, async ({
    page,
  }) => {
    await page.goto(`${WEB}/lab/${c.id}`);
    await expect(page.getByText("Step 1 of 8 · Introduction")).toBeVisible();
    await page.getByRole("button", { name: "What if" }).filter({ visible: true }).click();
    const panel = page.getByRole("dialog", { name: "What if" });
    if ("slider" in c.change)
      await panel.getByRole("slider", { name: c.change.slider }).fill(String(c.change.value));
    else await panel.getByRole("radio", { name: c.change.radio }).click();
    await panel.getByRole("button", { name: "Open on the bench" }).click();

    // Built already, at Measure, under a bar that says what changed.
    await expect(page.getByText("Step 3 of 8 · Measure").first()).toBeVisible();
    const bar = page.getByRole("status").filter({ hasText: "not marked" });
    await expect(bar).toContainText(BAR[c.id]!);
    // No conclusion and no report in a what-if run.
    for (const name of [/^\d+ Your notes/, /^\d+ Report/])
      await expect(page.getByRole("button", { name }).first()).toBeDisabled();
    expect(
      (await new AxeBuilder({ page }).analyze()).violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      ),
    ).toEqual([]);

    await bar.getByRole("button", { name: "Back to my practice" }).click();
    await expect(page.getByText("Step 1 of 8 · Introduction")).toBeVisible();
    await expect(bar).toBeHidden();
  });
}
