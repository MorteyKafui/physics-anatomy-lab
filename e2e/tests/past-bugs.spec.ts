import { expect, test } from "@playwright/test";

import { openSim, SIMS } from "./sims";
import { lengthBox, toMeasure } from "./walk";

// Bugs that only show in a browser, each as the rule it broke, over everything the rule covers
// (docs/explanation/past-bugs.md). The ones a property can reach are in packages/*/test and
// apps/web/test, in past-bugs.test.ts.
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "The same code runs at every size");
});

for (const { id } of SIMS)
  test(`${id}: leaving and coming back throws nothing, and the apparatus is whole`, async ({
    page,
  }) => {
    // The sonometer threw as it put its moving parts back, on every way out of it.
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await openSim(page, id);
    const figure = page.locator(".sim-bench .iso-stage svg").first();
    const parts = () => figure.locator("g").count();
    const before = await parts();
    // Links inside the site, so the page's code lives on and has to clean up after itself.
    await page.locator('a[href="/simulations"]').first().click();
    await expect(page).toHaveURL(/\/simulations$/);
    await page.locator(`main a[href="/simulations/${id}"]:visible`).first().click();
    await expect(figure).toBeAttached();
    await expect.poll(parts).toBe(before);
    expect(errors).toEqual([]);
  });

test("a link pressed just after a control still leaves, and Back returns to the set-up", async ({
  page,
}) => {
  // The address followed the control a moment later, and that dropped the move to the next page.
  await page.route(/\/simulations\?.*_rsc|\/simulations\/__next/, async (route) => {
    await new Promise((done) => setTimeout(done, 1000));
    await route.continue();
  });
  await openSim(page, "vibrating-string", "?load=3.0&l=60.0&wire=steel-30&fork=256");
  await expect(page).toHaveURL(/load=3\.0/);
  // Both in one go, as a quick hand (or a slow phone) does it.
  await page.evaluate(() => {
    const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    set.call(slider, String(Number(slider.value) + 3 * Number(slider.step)));
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector<HTMLAnchorElement>('a[href="/simulations"]')!.click();
  });
  await expect(page).toHaveURL(/\/simulations$/);
  await page.goBack();
  await expect(page).toHaveURL(/vibrating-string\?load=3\.3/);
  await expect(page.locator('input[type="range"]').first()).toHaveValue("3.3");
});

test("a simulation left just after a change does not write its set-up on the next page's address", async ({
  page,
}) => {
  // It follows a change a moment later, and wrote it on whatever page the visitor had reached.
  await openSim(page, "vibrating-string", "?load=3.0&l=60.0&wire=steel-30&fork=256");
  await page.evaluate(() => {
    const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    set.call(slider, String(Number(slider.value) + 3 * Number(slider.step)));
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    // The address moves on first, while the page left is still there: the moment it went wrong.
    History.prototype.pushState.call(history, history.state, "", "/simulations");
  });
  // Longer than it waits before it writes.
  await page.waitForTimeout(600);
  expect(new URL(page.url()).search).toBe("");
});

test("a number box holds its place when it is left, so a press after typing lands where it was aimed", async ({
  page,
}) => {
  // Its hint left the layout when the box did, and the buttons below jumped under the pointer.
  await toMeasure(page);
  const box = lengthBox(page);
  await box.scrollIntoViewIfNeeded();
  const places = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("button, input")].flatMap((e) => {
        const r = e.getBoundingClientRect();
        return r.width ? [Math.round(r.top)] : [];
      }),
    );
  await box.focus();
  const during = await places();
  await box.blur();
  expect(await places()).toEqual(during);
});

test("a simulation left just after a change does not write its set-up on the next page's address", async ({
  page,
}) => {
  await openSim(page, "mass-on-a-spring");
  await expect(page).toHaveURL(/\?m=/);
  // The change and the move in one go, as when a link is pressed before the short pause is over.
  await page.evaluate(() => {
    document.querySelector<HTMLElement>(".sim-side .sim-step")!.click();
    History.prototype.pushState.call(window.history, window.history.state, "", "/simulations");
  });
  await page.waitForTimeout(400);
  expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe("/simulations");
});
