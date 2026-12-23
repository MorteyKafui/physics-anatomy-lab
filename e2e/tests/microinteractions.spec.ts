import { expect, test } from "@playwright/test";
import { WEB } from "../playwright.config";
import { openSettings, settings } from "./room";

// The microinteractions taken from microinteractions.dev: the lab's value sliders (Edge-aware
// tooltip) and the plucked underline of the header and footer links (Plucked underline). Each study's "What to observe", keyboard and reduced motion.

test("the lab's sound sliders show their value over the thumb, kept inside the panel", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "The sound settings are the same on a phone");
  await page.goto(`${WEB}/lab/simple-pendulum`);
  await openSettings(page);
  await settings(page).getByRole("switch", { name: "Sound" }).click();
  const voice = page.getByRole("slider", { name: "Coach voice" });
  await expect(voice).toBeVisible();
  const field = page.locator(".pa-value-slider").filter({ has: voice });
  const tip = field.locator(".pa-vs-tip");
  await expect(tip).toContainText("Coach voice");
  // The keys work on the native slider, and the label and its spoken value follow at once.
  await voice.focus();
  await page.keyboard.press("End");
  await expect(tip).toContainText("100%");
  await expect(voice).toHaveAttribute("aria-valuetext", "100%");
  // At the end the label stops at the edge while its arrow stays on the thumb.
  const box = (await field.boundingBox())!;
  const t = (await tip.boundingBox())!;
  expect(t.x + t.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
  const arrow = (await field.locator(".pa-vs-arrow").boundingBox())!;
  expect(arrow.x + arrow.width / 2).toBeGreaterThan(box.x + box.width - 24);
  await page.keyboard.press("Home");
  await expect(tip).toContainText("0%");
  // A 44px touch target.
  expect((await voice.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test("a header link's underline is plucked where the mouse enters, and rings out", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Below 1024px the links are in the menu");
  await page.goto(`${WEB}/experiments`);
  const about = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" });
  const box = (await about.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width * 0.32, box.y + box.height / 2 + 1);
  await expect(about).toHaveAttribute("data-plucked", "");
  await expect(about).toHaveAttribute("data-ringing", "");
  // A longer link rings longer: 13ms a pixel, from 400 to 1200ms.
  const ms = await about.evaluate((el) =>
    parseFloat(el.style.getPropertyValue("--pluck-duration")),
  );
  expect(ms).toBeGreaterThanOrEqual(400);
  expect(ms).toBeLessThanOrEqual(1200);
  await page.mouse.move(box.x + box.width / 2, box.y + 200);
  await expect(about).not.toHaveAttribute("data-plucked", "");
  // The current page keeps its own line and has no string.
  const current = page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Experiments" });
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current.locator(".pa-pluck-string")).toHaveCount(0);
});

test("every footer link is plucked like the header's, under its words and nothing else", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "A phone has no pointer to hover with");
  for (const path of ["", "/experiments"]) {
    await page.goto(`${WEB}${path}`);
    const foot = page.getByRole("contentinfo", { name: "Site", exact: true });
    const links = foot.locator("nav a, .end a");
    expect(await links.count()).toBeGreaterThan(10);
    await expect(links.locator(".pa-pluck-string")).toHaveCount(await links.count());
    for (const name of ["Mechanics", "Donate", "Privacy"]) {
      const link = foot.getByRole("link", { name });
      await link.scrollIntoViewIfNeeded();
      const box = (await link.boundingBox())!;
      await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2);
      await page.mouse.move(box.x + box.width * 0.62, box.y + box.height / 2 + 1);
      await expect(link).toHaveAttribute("data-plucked", "");
      await expect(link).toHaveCSS("text-decoration-line", "none");
    }
    // A topic's line starts where its name does, past its colour.
    const topic = foot.getByRole("link", { name: "Mechanics" });
    const [dot, string] = [
      (await topic.locator("i").boundingBox())!,
      (await topic.locator(".pa-pluck-string").boundingBox())!,
    ];
    expect(string.x).toBeGreaterThan(dot.x + dot.width);
  }
});

test("Back to the top in the footer still goes there", async ({ page }) => {
  await page.goto(`${WEB}/experiments`);
  const top = page.getByRole("contentinfo").getByRole("link", { name: "Back to the top" });
  await top.focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);
});
