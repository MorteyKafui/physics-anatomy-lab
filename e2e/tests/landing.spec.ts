import { EXAM_MINUTES, EXAM_PARTS, pendulumExample, simplePendulum } from "@pa/experiments";
import { gFromPeriod, imageDistance, periodExact, recordedPeriod } from "@pa/physics";
import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";

// The landing page (design/mockups/redesign/home.html, ADR 0062).

/** The mean of the example's two timings at a length: in full, and with a place too few. */
function meanAt(length: number) {
  const row = pendulumExample().find((r) => r.l === length)!;
  const hundredths = Math.round(row.t1! * 100) + Math.round(row.t2! * 100);
  return {
    mean: (hundredths / 200).toFixed(3),
    slip: (Math.round(hundredths / 2) / 100).toFixed(2),
  };
}

/** The hero's dots as they are on the screen, whatever draws them, without what lies over them. */
async function dots(page: Page) {
  const png = await page.locator("#top canvas").screenshot({
    style:
      "header { display: none !important; } .pa-hero-words, .pa-hero-veil, .pa-hero-curve { visibility: hidden !important; }",
  });
  return page.evaluate(
    async (data) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      const g = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
      g.drawImage(image, 0, 0);
      const px = g.getImageData(0, 0, image.width, image.height).data;
      let sum = 0;
      let lit = 0;
      for (let i = 0; i < px.length; i += 4) {
        const light = px[i]! + px[i + 1]! + px[i + 2]!;
        sum = (sum * 31 + light) % 2147483647;
        if (light > 60) lit++;
      }
      return { sum, lit };
    },
    `data:image/png;base64,${png.toString("base64")}`,
  );
}
/** A checksum of the dots, to tell one frame from another. */
const checksum = async (page: Page) => (await dots(page)).sum;
/** How many pixels are not the background. */
const litPixels = async (page: Page) => (await dots(page)).lit;

test("the hero: the headline, its action, and the live slits behind it", async ({ page }) => {
  await page.goto(WEB);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Physics from first principles");
  const canvas = page.locator("#top canvas");
  await expect(canvas).toHaveAttribute("aria-label", /^Particles landing/);
  await expect(canvas).toHaveAttribute("data-scene", /^(twoSlits|detector|oneSlit|fourSlits)$/);

  // Where it goes; the link test below checks that every page linked from here answers.
  await expect(
    page.locator("#top").getByRole("link", { name: "Browse the experiments" }),
  ).toHaveAttribute("href", "/experiments");
  await expect(
    page.locator("#top").getByRole("link", { name: "Explore the simulations" }),
  ).toHaveAttribute("href", "/simulations");
  // The title speaks for itself: no paragraph, and no buttons that change the slits.
  await expect(page.locator("#top p")).toHaveCount(0);
  await expect(page.locator("#top button")).toHaveCount(0);
});

test("the slits change by themselves, and every dot glides to the new pattern", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(WEB, { waitUntil: "load" });
  await page.clock.runFor(3000);
  const canvas = page.locator("#top canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true");
  await expect(canvas).toHaveAttribute("data-scene", "twoSlits");
  const curve = page.locator("#top .pa-hero-curve .line");
  const before = await curve.getAttribute("d");
  await page.clock.runFor(12_000);
  await expect(canvas).toHaveAttribute("data-scene", "fourSlits");
  await expect(canvas).toHaveAttribute("aria-label", /^Particles landing/);
  expect(await curve.getAttribute("d")).not.toBe(before);
});

test("the page never says how many experiments or simulations there are", async ({ page }) => {
  await page.goto(WEB);
  const words = await page.locator("body").innerText();
  expect(words).not.toMatch(
    /\b(\d+|two|three|four|five|six|seven|eight|nine|ten)\s+(\w+\s+)?(experiments|simulations|practicals)\b/i,
  );
  // One name for each area (Mortey, 22 December 2026).
  expect(words).not.toMatch(/practical/i);
});

test("the dots keep fading in and out, once the page has loaded", async ({ page }) => {
  await page.goto(WEB, { waitUntil: "load" });
  await expect.poll(() => litPixels(page), { timeout: 10_000 }).toBeGreaterThan(200);
  const first = await checksum(page);
  await expect.poll(() => checksum(page)).not.toBe(first);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the hero draws one finished pattern and stops (brief, decision 2)", async ({ page }) => {
    await page.goto(WEB, { waitUntil: "load" });
    await expect.poll(() => litPixels(page)).toBeGreaterThan(2000);
    // It is drawn once more if its box changes size, as when the fonts come in late. Then it is still.
    await expect(async () => {
      const drawn = await checksum(page);
      await page.waitForTimeout(1000);
      expect(await checksum(page)).toBe(drawn);
    }).toPass({ timeout: 8000 });
  });
});

test("no account links: the lab is open to anyone (ADR 0047)", async ({ page }) => {
  await page.goto(WEB);
  const hrefs = await page
    .locator("a[href]")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  for (const href of hrefs) expect(href).not.toMatch(/^\/(sign-in|join|account|teach)/);
  await expect(page.getByText(/sign up|log in|class code/i)).toHaveCount(0);
});

test("every link goes somewhere real (brief, decision 7)", async ({ page, request }) => {
  // Each linked page can be large to render.
  test.setTimeout(120_000);
  await page.goto(WEB);
  const hrefs = await page
    .locator("a[href]")
    .evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))]);
  expect(hrefs.length).toBeGreaterThan(3);
  for (const href of hrefs) {
    if (href.startsWith("#")) {
      await expect(page.locator(href), href).toHaveCount(1);
    } else {
      // A fresh connection each time: a reused keep-alive socket can be closed by the server at the
      // moment it is reused (Node's 5 s idle timeout), which reads as ECONNRESET.
      const response = await request.get(new URL(href, WEB).href, {
        headers: { connection: "close" },
      });
      expect(response.status(), href).toBe(200);
    }
  }
});

test("the header becomes a floating bar once the page scrolls", async ({ page }) => {
  await page.goto(WEB);
  const bar = page.locator("[data-scrolled]");
  await expect(bar).toHaveAttribute("data-scrolled", "false");
  await page.mouse.wheel(0, 400);
  await expect(bar).toHaveAttribute("data-scrolled", "true");
});

test.describe("Time it yourself", () => {
  const figure = (page: Page) => page.getByRole("figure").filter({ hasText: "Drag the bob" });

  test("its readings are the physics', and counting from one makes g about 11% too high", async ({
    page,
  }) => {
    await page.goto(WEB);
    const T = periodExact({ length: 0.8, g: 9.81, amplitude: (8 * Math.PI) / 180 });
    const f = figure(page);
    // The lab's own bench, fetched as the section comes near.
    await f.scrollIntoViewIfNeeded();
    await expect(f.locator('svg [data-material="brass"], svg .pa-bob').first()).toBeAttached();
    await expect(f).toContainText(`${T.toFixed(3)} s`);
    await expect(f).toContainText(gFromPeriod(0.8, T).toFixed(2));
    await f.getByRole("button", { name: "one" }).click();
    await expect(f.getByRole("button", { name: "one" })).toHaveAttribute("aria-pressed", "true");
    const T19 = recordedPeriod(T, 20, 1);
    await expect(f).toContainText(`${T19.toFixed(3)} s`);
    await expect(f.locator("p[role=status]")).toContainText("Your g is about 11% too high");
  });

  test("dragged wide, the coach says why the period grew", async ({ page }) => {
    await page.goto(WEB);
    const f = figure(page);
    await f.scrollIntoViewIfNeeded();
    await expect(page.locator("figure[data-ready]")).toHaveCount(1);
    const bench = f.getByRole("slider");
    const box = (await bench.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.63, box.y + box.height * 0.6);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.95, box.y + box.height * 0.5, { steps: 5 });
    await page.mouse.up();
    const wide = Number(await bench.getAttribute("aria-valuenow"));
    expect(wide).toBeGreaterThan(12);
    await expect(f.locator("p[role=status]")).toContainText(`That swing is ${wide}°`);
  });

  test("works from the keyboard: the arrows pull the bob, Enter lets it go", async ({ page }) => {
    await page.goto(WEB);
    const bob = figure(page).getByRole("slider");
    await bob.focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(bob).toHaveAttribute("aria-valuenow", "14");
    await expect(figure(page).locator("p[role=status]")).toContainText("That swing is 14°");
  });
});

test("the topics fold away going down the page, and come back going up or by keyboard", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "below 1024px the topics are in the menu");
  await page.goto(WEB);
  const heat = page.locator("header").getByRole("button", { name: "Heat" });
  await expect(heat).toBeVisible();
  // Again until it folds: a scroll before the page has hydrated is not heard.
  await expect(async () => {
    await page.mouse.wheel(0, 500);
    await expect(heat).toBeHidden({ timeout: 1000 });
  }).toPass();
  await page.mouse.wheel(0, -100);
  await expect(heat).toBeVisible();
  // Open, a topic's menu is not cut off by the row it hangs from.
  await heat.click();
  const link = page.locator("header").getByRole("link", { name: "All heat experiments" });
  await link.click({ trial: true });
  await page.keyboard.press("Escape");
  await page.mouse.move(5, 600);
  await heat.blur();
  await page.mouse.wheel(0, 500);
  await expect(heat).toBeHidden();
  await page.locator("header").getByRole("link", { name: "Experiments", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(heat).toBeVisible();
});

test("the page says what it is, and the pendulum leads to its own experiment", async ({ page }) => {
  await page.goto(WEB);
  const section = page.locator("#time");
  await expect(section).toContainText("Physics Anatomy is a virtual physics lab.");
  await expect(section.getByRole("link", { name: "Do this experiment" })).toHaveAttribute(
    "href",
    "/lab/simple-pendulum",
  );
  // Nothing on the page asks for what its ending says is not needed.
  await expect(page.locator("main")).not.toContainText(/install it/i);
});

test("on a phone a part, the figure and the note are on one screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(WEB);
  const section = page.locator("#anatomy");
  const list = section.getByRole("group", { name: "Parts of the apparatus" });
  await list.scrollIntoViewIfNeeded();
  await expect(section.locator('[data-part="cork"][data-lit]')).not.toHaveCount(0);
  await expect(async () => {
    await list.getByRole("button", { name: "Stopwatch" }).click();
    await expect(section.getByRole("status")).toContainText(
      `Reads to ${simplePendulum.stopwatch.resolution} s`,
      { timeout: 1000 },
    );
  }).toPass();
  await expect(section.locator('[data-part="watch"][data-lit]')).not.toHaveCount(0);
  const top = (await list.boundingBox())!.y;
  const slider = (await section.getByRole("slider").boundingBox())!;
  expect(slider.y + slider.height - top).toBeLessThan(844 - 80);
});

test("Every part has a job: each part's note, and the stand pulled apart", async ({ page }) => {
  // The wide layout, where pointing at a part shows its note; a phone has its own, above.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(WEB);
  const section = page.locator("#anatomy");
  // Focused again until the note shows: a focus before the page has hydrated opens nothing.
  const stopwatch = section.getByRole("button", { name: /^Stopwatch/ });
  await expect(async () => {
    await stopwatch.blur();
    await stopwatch.focus();
    await expect(section.getByRole("tooltip")).toContainText(
      `Reads to ${simplePendulum.stopwatch.resolution} s`,
      { timeout: 1_000 },
    );
  }).toPass();
  // The Anatomy figure (packages/apparatus) loads as the section nears; taken apart, the bob
  // rises out of the clamp with its thread and cork.
  const bob = section.locator('[data-part="bob"]').first();
  await expect(bob).toBeAttached();
  // Measured from the figure's own top, so scrolling to the slider (on a phone) cannot move it.
  const top = async () =>
    bob.evaluate(
      (el) =>
        el.getBoundingClientRect().top -
        el.closest(".pa-anatomy-figure")!.getBoundingClientRect().top,
    );
  await section.getByRole("slider").fill("0");
  const assembled = await top();
  await section.getByRole("slider").fill("100");
  await expect.poll(top).toBeLessThan(assembled - 10);
});

test("Caught the moment it happens: the coach says what the lab says", async ({ page }) => {
  await page.goto(WEB);
  const { slip } = meanAt(0.8);
  // The demo loads as its section nears the screen, as when a visitor scrolls down to it.
  await page.locator("#coach").scrollIntoViewIfNeeded();
  await expect(page.getByRole("img", { name: /A results table being filled in/ })).toContainText(
    `Row 2, mean t: ${slip} needs 3 decimal places`,
  );
});

test.describe("with reduced motion, the demos hold still", () => {
  test.use({ reducedMotion: "reduce" });

  test("the coach demo shows the corrected mean and its note", async ({ page }) => {
    await page.goto(WEB);
    await page.locator("#coach").scrollIntoViewIfNeeded();
    const { slip, mean: whole } = meanAt(0.8);
    // The still is the payoff: the corrected mean recorded, T beside it, and the coach's note.
    const mean = page.locator('.pa-coach [data-target="mean"]');
    await expect(mean).toHaveText(whole);
    await expect(mean).toHaveAttribute("data-done", "true");
    await expect(page.locator(".pa-coach-T")).toContainText(
      (Number(whole) / simplePendulum.swings).toFixed(3),
    );
    await expect(page.locator(".pa-coach-note")).toHaveCSS("opacity", "1");
    await expect(page.locator(".pa-coach-note")).toContainText(
      `Row 2, mean t: ${slip} needs 3 decimal places`,
    );
  });
});

test.describe("the feature bento", () => {
  test("the graph switches between colour and black and white", async ({ page }) => {
    await page.goto(WEB);
    const graph = page.getByRole("img", { name: /graph of T² against l/ });
    await expect(graph).toHaveAttribute("aria-label", /^Colour graph/);
    await page.getByRole("button", { name: "Black and white" }).click();
    await expect(graph).toHaveAttribute("aria-label", /^Black and white graph/);
  });

  test("the connection tile shows the real connection", async ({ page, context }) => {
    await page.goto(WEB);
    const tile = page.locator("[data-online]");
    await expect(tile).toContainText("Online: your work is kept on this device");
    await context.setOffline(true);
    await expect(tile).toContainText("Offline: the lab keeps working");
    await context.setOffline(false);
  });

  test("What if: the image moves with the object, by the lens equation", async ({ page }) => {
    await page.goto(WEB);
    const tile = page.locator("#what-if");
    const slider = tile.getByRole("slider", { name: /^Object distance, u/ });
    const says = tile.locator("p[role=status]");
    // Again until it answers: a change before the page has hydrated is not heard.
    await expect(async () => {
      await slider.fill("29");
      await slider.fill("30");
      await expect(says).toContainText("Image 30.0 cm away, upside down, 1.0 times the size.", {
        timeout: 1000,
      });
    }).toPass();
    await slider.fill("20");
    await expect(says).toContainText(`${(imageDistance(0.2, 0.15) * 100).toFixed(1)} cm away`);
    await slider.fill("15");
    await expect(says).toContainText("No image. At the focal point");
    await slider.fill("10");
    await expect(says).toContainText("Look through the lens and it magnifies 3.0 times.");
  });

  test("Fix the experiment: a cause gets the model's own verdict", async ({ page }) => {
    await page.goto(WEB);
    const causes = page.getByRole("group", { name: "Possible causes" });
    const card = page.locator(".pa-fix");
    await expect(card.getByRole("status")).toHaveText("What went wrong?");
    await expect(async () => {
      await causes.getByRole("button").first().click();
      await expect(card.getByRole("status")).toHaveText("Right: that explains it", {
        timeout: 1000,
      });
    }).toPass();
    await causes.getByRole("button").nth(1).click();
    await expect(card.getByRole("status")).not.toHaveText("Right: that explains it");
  });
});

test.describe("Exam mode's hour", () => {
  const section = (page: Page) => page.locator("#exam");

  test("the parts are the lab's own, and a part or the slider shows any moment", async ({
    page,
  }) => {
    await page.goto(WEB);
    await section(page).scrollIntoViewIfNeeded();
    const parts = section(page).locator("ol button");
    await expect(parts).toHaveCount(EXAM_PARTS.length);
    for (const [i, p] of EXAM_PARTS.entries())
      await expect(parts.nth(i)).toContainText(`${p.minutes} min`);
    const desk = section(page).getByRole("img", { name: /^An exam desk/ });
    await expect(desk).toBeVisible();
    // To the table: the readings are written, the graph is not.
    await parts.filter({ hasText: "Table" }).click();
    await expect(parts.filter({ hasText: "Table" })).toHaveAttribute("aria-pressed", "true");
    const written = (words: string | RegExp) =>
      desk.locator("g[data-w]").filter({ hasText: words });
    await expect(written("l / m").first()).toHaveCSS("visibility", "visible");
    await expect(written(/^slope = /)).toHaveCSS("visibility", "hidden");
    // To the end: the slope and g, and time is up.
    const slider = section(page).getByRole("slider", { name: "Minutes into the exam" });
    await slider.fill(String(EXAM_MINUTES));
    await expect(section(page).locator("output")).toHaveText("Time is up");
    await expect(written(/^slope = /)).toHaveCSS("visibility", "visible");
    await expect(section(page).getByRole("link", { name: "Choose an experiment" })).toHaveAttribute(
      "href",
      "/exam",
    );
  });

  test("the clock starts, and pauses where it is", async ({ page }) => {
    await page.goto(WEB);
    await section(page).scrollIntoViewIfNeeded();
    const slider = section(page).getByRole("slider");
    // A moment chosen by hand: the hour does not run away from it.
    await expect(async () => {
      await slider.fill("20");
      await expect(section(page).locator("output")).toHaveText("40 min left", { timeout: 1000 });
    }).toPass();
    await section(page).getByRole("button", { name: "Start the clock" }).click();
    await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(22);
    await section(page).getByRole("button", { name: "Pause" }).click();
    const at = await slider.inputValue();
    await page.waitForTimeout(400);
    expect(await slider.inputValue()).toBe(at);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("the finished, marked script is shown, and nothing runs", async ({ page }) => {
      await page.goto(WEB);
      await section(page).scrollIntoViewIfNeeded();
      await expect(section(page).locator("output")).toHaveText("Time is up");
      await expect(section(page).getByRole("button", { name: "Run the hour again" })).toBeVisible();
    });
  });
});

test("the footer's topics stand two by two, each on one line where there is room", async ({
  page,
}) => {
  for (const width of [360, 390, 768, 1024, 1251, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(WEB);
    const links = page
      .getByRole("contentinfo", { name: "Site" })
      .getByRole("navigation", { name: "Topics" })
      .getByRole("link");
    const name = page.locator(".pa-foot .who a");
    expect((await name.boundingBox())!.height, `${width}`).toBeLessThan(40);
    const at = await links.evaluateAll((all) =>
      all.map((a) => {
        const { x, y, right, height } = a.getBoundingClientRect();
        return { x: Math.round(x), y: Math.round(y), right, height };
      }),
    );
    expect(at.length).toBeGreaterThan(3);
    expect(new Set(at.map((p) => p.x)).size, `${width}`).toBe(2);
    for (let i = 1; i < at.length; i += 2) {
      expect(at[i]!.y, `${width}`).toBe(at[i - 1]!.y);
      expect(at[i]!.x).toBeGreaterThan(at[i - 1]!.right);
    }
    for (const p of at) {
      // On a phone the longest may take a second line, never a third.
      expect(p.height, `${width}`).toBeLessThan(width < 520 ? 52 : 46);
      expect(p.right).toBeLessThanOrEqual(width);
    }
  }
});

test("the footer: every place on the site, by group, and the way back up", async ({ page }) => {
  await page.goto(WEB);
  const footer = page.getByRole("contentinfo", { name: "Site" });
  await footer.scrollIntoViewIfNeeded();
  for (const [group, link, href] of [
    ["Explore", "Exam mode", "/exam"],
    ["Topics", "Electricity and magnetism", "/experiments?topic=electricity"],
    ["Topics", "Waves and sound", "/simulations"],
    ["Physics Anatomy", "The team", "/about"],
    ["Take part", "Contribute", "/contribute"],
  ] as const)
    await expect(
      footer.getByRole("navigation", { name: group }).getByRole("link", { name: link }),
    ).toHaveAttribute("href", href);
  await footer.getByRole("link", { name: "Back to the top" }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(20);
});

test.describe("Or just play with the physics", () => {
  const section = (page: Page) => page.locator("#simulations");

  test("the live sonometer's readout follows its slider, from the model", async ({ page }) => {
    await page.goto(WEB);
    const slider = section(page).getByRole("slider", { name: "Length between the bridges" });
    await expect(slider).toHaveValue("39");
    await expect(section(page)).toContainText("f₁ = 256.0 Hz · v = 199.7 m/s");
    // The page serves a still with a disabled slider; the live demo loads as the section nears
    // the screen, as it does when a visitor scrolls down to it.
    await section(page).scrollIntoViewIfNeeded();
    await expect(slider).toBeEnabled();
    // Half the length, twice the note: f = v / 2l.
    await slider.fill("78");
    await expect(section(page)).toContainText("78.0 cm");
    await expect(section(page)).toContainText("f₁ = 128.0 Hz · v = 199.7 m/s");
  });
});

test("the footer leads to the licences of what the site is made of", async ({ page }) => {
  await page.goto(WEB);
  await page.getByRole("contentinfo").getByRole("link", { name: "Licences" }).click();
  await expect(page).toHaveURL(/\/notices\.txt$/);
  await expect(page.locator("body")).toContainText("react-dom");
  await expect(page.locator("body")).toContainText("SIL Open Font License");
});
