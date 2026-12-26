import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

import { expect, test, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { WEB } from "../playwright.config";

import { openSim, SIMS, tool } from "./sims";
import { LAB, toMeasure } from "./walk";

// Each budget is measured alone, one test after another: a page measured beside another test's
// animating page would be timed against a busy CPU.
test.describe.configure({ mode: "default" });

// Master plan section 13: Largest Contentful Paint on the landing page over slow 4G is 2.5 s or less.
const LCP_BUDGET_MS = 2500;

// Lighthouse's slow 4G profile: 150 ms round trip, 1.6 Mbit/s down, 750 kbit/s up, CPU slowed 4×.
const SLOW_4G = {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
};

test("landing page LCP over slow 4G is within budget", async ({ page, browserName }, info) => {
  // Runs in the "performance" project only (phone size, alone; see playwright.config.ts).
  test.skip(browserName !== "chromium", "Network throttling needs the Chrome DevTools Protocol");

  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", SLOW_4G);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  await page.goto(WEB, { waitUntil: "load" });
  const lcp = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
          if (last) resolve(last.startTime);
        }).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );

  info.annotations.push({ type: "LCP", description: `${Math.round(lcp)} ms` });
  expect(lcp).toBeLessThanOrEqual(LCP_BUDGET_MS);
});

test("the landing page does not shift as it loads: CLS is 0", async ({ page }) => {
  // Landing page brief, decision 9: explicit sizes everywhere, nothing pushed down once painted.
  await page.addInitScript(() => {
    (window as unknown as { cls: number }).cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
      })[])
        if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(WEB, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBe(0);
});

test("the landing page answers a tap within 200 ms on the benchmark phone (INP)", async ({
  page,
}, info) => {
  // Landing page brief, decision 9: the slowest of the page's own interactions, at 6× CPU, once
  // the demos have hydrated (as the lab's own test measures the lab once it is ready).
  await page.goto(WEB, { waitUntil: "load" });
  // The bench is fetched as its section comes near, so go there first.
  await page.getByRole("figure").filter({ hasText: "Drag the bob" }).scrollIntoViewIfNeeded();
  await expect(page.locator("figure[data-ready]")).toHaveCount(1);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  type Seen = { name: string; target: string; duration: number }[];
  await page.evaluate(() => {
    const seen: Seen = [];
    (window as unknown as { seen: Seen }).seen = seen;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & { target?: Element })[])
        seen.push({
          name: e.name,
          target: (e.target?.textContent ?? "").trim().slice(0, 24),
          duration: e.duration,
        });
    }).observe({ type: "event", buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
  });
  // A visitor scrolls to a demo and then taps it; scrolling renders the sections that
  // content-visibility skipped, and is not part of a tap's response.
  const settle = async (where: Locator) => {
    await where.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
  };
  const demo = page.getByRole("figure").filter({ hasText: "Drag the bob" });
  await settle(demo);
  for (const name of ["one", "zero", "one", "zero"])
    await demo.getByRole("button", { name }).click();
  const part = page.locator("#anatomy").getByRole("button", { name: /^Split cork/ });
  await settle(part);
  await part.click();
  await page.locator("#anatomy").getByRole("slider").fill("100");
  await page.waitForTimeout(500);
  const seen = await page.evaluate(() => (window as unknown as { seen: Seen }).seen);
  const slowest = seen.reduce((a, b) => (b.duration > a.duration ? b : a), {
    name: "none",
    target: "",
    duration: 0,
  });
  info.annotations.push({
    type: "slowest interaction",
    description: `${Math.round(slowest.duration)} ms (${slowest.name} on "${slowest.target}")`,
  });
  expect(slowest.duration).toBeLessThanOrEqual(200);
});

/*
 * The benchmark phone, emulated (master plan, "Performance budgets"): a low-cost Android phone
 * with 2 GB of RAM on slow 4G. Chrome's CPU is slowed 6× and the network set to slow 4G; each
 * budget below is the plan's. A real phone run follows docs/how-to/benchmark-phone.md.
 */
const BENCHMARK_CPU = 6;
const KB = 1024;
const MB = 1024 * 1024;

/** The size of these addresses, compressed. */
async function packed(request: APIRequestContext, urls: readonly string[]) {
  let bytes = 0;
  for (const url of urls)
    bytes += gzipSync(await (await request.get(`${WEB}${url}`)).body()).length;
  return bytes;
}

const scriptBytes = (page: Page) =>
  page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((e) => /\.js(\?|$)/.test(e.name))
      .reduce((n, e) => n + (e as PerformanceResourceTiming).transferSize, 0),
  );

test.describe("the benchmark phone, emulated", () => {
  // A first visit, as the phone makes it: nothing cached by a service worker yet.
  test.use({ serviceWorkers: "block" });

  test("the app shell and the lab download within their JavaScript budgets", async ({
    browser,
  }, info) => {
    // Twenty-two pages, about a second each: 23 to 30 s on the development PC, and more to come.
    test.setTimeout(90_000);
    // Each page in a fresh browser, so nothing comes from the other's cache.
    const firstVisit = async (url: string) => {
      const context = await browser.newContext({ serviceWorkers: "block" });
      const page = await context.newPage();
      await page.goto(url, { waitUntil: "networkidle" });
      const bytes = await scriptBytes(page);
      await context.close();
      return bytes;
    };
    const shell = await firstVisit(WEB);
    const total = await firstVisit(LAB);
    // Ohm's law, overhauled to the pendulum's standard, is held to the same lab budget.
    const ohms = await firstVisit(`${WEB}/lab/ohms-law`);
    // So are both converging lens experiments.
    const lens = await firstVisit(`${WEB}/lab/converging-lens`);
    const pins = await firstVisit(`${WEB}/lab/converging-lens-pins`);
    // And both method of mixtures experiments.
    const water = await firstVisit(`${WEB}/lab/method-of-mixtures`);
    const solid = await firstVisit(`${WEB}/lab/method-of-mixtures-solid`);
    // Simulations (ADR 0049) share the lab's budget.
    const sims: { name: string; bytes: number }[] = [];
    for (const { id, name } of SIMS)
      sims.push({ name, bytes: await firstVisit(`${WEB}/simulations/${id}`) });
    info.annotations.push(
      { type: "shell JS", description: `${(shell / KB).toFixed(1)} KB compressed` },
      { type: "lab JS", description: `${(total / KB).toFixed(1)} KB compressed` },
      { type: "Ohm's law lab JS", description: `${(ohms / KB).toFixed(1)} KB compressed` },
      { type: "lens lab JS", description: `${(lens / KB).toFixed(1)} KB compressed` },
      { type: "two-pin lab JS", description: `${(pins / KB).toFixed(1)} KB compressed` },
      { type: "mixtures lab JS", description: `${(water / KB).toFixed(1)} KB compressed` },
      { type: "hot-solid lab JS", description: `${(solid / KB).toFixed(1)} KB compressed` },
      ...sims.map(({ name, bytes }) => ({
        type: `${name} JS`,
        description: `${(bytes / KB).toFixed(1)} KB compressed`,
      })),
    );
    // The shell 200 KB or less; each lab is the shell plus its practical, 200 KB more at most
    // (ADR 0053, up from 160 KB in ADR 0044).
    expect(shell).toBeLessThanOrEqual(200 * KB);
    expect(total).toBeLessThanOrEqual((200 + 200) * KB);
    expect(ohms).toBeLessThanOrEqual((200 + 200) * KB);
    expect(lens).toBeLessThanOrEqual((200 + 200) * KB);
    expect(pins).toBeLessThanOrEqual((200 + 200) * KB);
    expect(water).toBeLessThanOrEqual((200 + 200) * KB);
    expect(solid).toBeLessThanOrEqual((200 + 200) * KB);
    for (const { name, bytes } of sims) expect(bytes, name).toBeLessThanOrEqual((200 + 200) * KB);
  });

  test("the offline pack, everything the service worker keeps, is 4 MB or less compressed", async ({
    request,
  }, info) => {
    const sw = await (await request.get(`${WEB}/sw.js`)).text();
    const urls = [...sw.matchAll(/"url":"([^"]+)"/g)].map((m) => m[1]!);
    expect(urls.length).toBeGreaterThan(20);
    const compressed = await packed(request, urls);
    info.annotations.push({
      type: "offline pack",
      description: `${urls.length} files, ${(compressed / MB).toFixed(2)} MB compressed`,
    });
    // 4 MB for what everyone keeps (ADR 0054). A simulation's own files are apart (ADR 0066).
    expect(compressed).toBeLessThanOrEqual(4 * MB);
  });

  test("what a device keeps for one simulation is 150 KB or less compressed", async ({
    request,
  }, info) => {
    const { simulations } = JSON.parse(
      await readFile(
        new URL("../../apps/web/.next/simulation-packs.json", import.meta.url),
        "utf8",
      ),
    ) as { simulations: Record<string, string[]> };
    expect(Object.keys(simulations).length).toBeGreaterThan(0);
    for (const [id, urls] of Object.entries(simulations)) {
      const size = await packed(request, urls);
      info.annotations.push({ type: id, description: `${(size / KB).toFixed(1)} KB compressed` });
      expect(size, id).toBeLessThanOrEqual(150 * KB);
    }
  });

  test("the bob swings at 30 fps or more, answers a tap within 200 ms, and stays under 150 MB", async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    await toMeasure(page);
    await page.clock.resume();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", SLOW_4G);

    // The bob really moves while the frames are counted. Its position is sampled through the
    // count, not just before and after: two samples a few periods apart can land on the same
    // point of the swing (the period is about 1.8 s).
    const { fps, travel } = await page.evaluate(
      () =>
        new Promise<{ fps: number; travel: number }>((resolve) => {
          const bob = document.querySelector('[data-part="bob"]');
          const xs: number[] = [];
          let frames = 0;
          const start = performance.now();
          const tick = () => {
            frames += 1;
            if (bob && frames % 10 === 0) xs.push(bob.getBoundingClientRect().x);
            if (performance.now() - start < 4000) requestAnimationFrame(tick);
            else
              resolve({
                fps: frames / ((performance.now() - start) / 1000),
                travel: xs.length ? Math.max(...xs) - Math.min(...xs) : 0,
              });
          };
          requestAnimationFrame(tick);
        }),
    );
    expect(travel).toBeGreaterThan(1);

    /*
     * Interaction to Next Paint, as the browser times it: the longest of Start, a count and Stop,
     * the taps a phone run reads (docs/how-to/benchmark-phone.md). Only taps made at the
     * benchmark speed count, not the ones that built the bench before it was slowed. One round's
     * longest tap moves by 100 ms or more with whatever else the computer running the test is
     * doing, so the round is made five times and the median round is held to the budget; every
     * round is reported.
     */
    type Taps = { __taps: { at: number; ms: number }[] };
    await page.evaluate(() => {
      const w = window as unknown as Taps;
      w.__taps = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) w.__taps.push({ at: e.startTime, ms: e.duration });
      }).observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
    });
    const rounds: number[] = [];
    for (let i = 0; i < 5; i++) {
      const from = await page.evaluate(() => performance.now());
      await page.getByRole("button", { name: "Start", exact: true }).click();
      await page.getByRole("button", { name: "Count a pass" }).click();
      await page.getByRole("button", { name: "Stop", exact: true }).click();
      await page.waitForTimeout(500);
      rounds.push(
        await page.evaluate(
          (since) =>
            Math.max(
              0,
              ...(window as unknown as Taps).__taps.filter((t) => t.at >= since).map((t) => t.ms),
            ),
          from,
        ),
      );
    }
    const inp = [...rounds].sort((a, b) => a - b)[2]!;

    await cdp.send("Performance.enable");
    const heap = (await cdp.send("Performance.getMetrics")).metrics.find(
      (m) => m.name === "JSHeapUsedSize",
    )!.value;

    info.annotations.push(
      { type: "frame rate", description: `${fps.toFixed(1)} fps at ${BENCHMARK_CPU}× CPU` },
      {
        type: "slowest interaction",
        description: `${Math.round(inp)} ms, the median of five rounds (${rounds.map(Math.round).join(", ")} ms)`,
      },
      { type: "memory", description: `${(heap / MB).toFixed(0)} MB of JavaScript heap` },
    );
    expect(fps).toBeGreaterThanOrEqual(30);
    expect(inp).toBeLessThanOrEqual(200);
    expect(heap).toBeLessThanOrEqual(150 * MB);
  });
});

/** The page's frames, counted for three seconds. */
const framesPerSecond = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const from = performance.now();
        let frames = 0;
        const count = () => {
          frames++;
          const gone = performance.now() - from;
          if (gone < 3000) requestAnimationFrame(count);
          else resolve((frames * 1000) / gone);
        };
        requestAnimationFrame(count);
      }),
  );

test("with motion reduced, a bob set swinging still moves at 30 fps or more", async ({
  page,
}, info) => {
  // The rule that stills decorations started a transition on every part of the bench at every frame.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await toMeasure(page);
  await page.clock.resume();
  // Reduced motion opens the bench paused; the student lets it go.
  const play = page.getByRole("button", { name: "Play", exact: true });
  if (await play.isVisible()) await play.click();
  const bob = page.locator('[data-part="bob"]').first();
  const from = await bob.boundingBox();
  await expect.poll(async () => (await bob.boundingBox())?.x).not.toBe(from?.x);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
  await page.waitForTimeout(1000);
  const fps = await framesPerSecond(page);
  info.annotations.push({ type: "reduced motion", description: `${fps.toFixed(0)} fps` });
  expect(fps).toBeGreaterThanOrEqual(30);
});

for (const [id, go, hold] of [
  ["mass-on-a-spring", "Let go", "Hold it again"],
  ["projectile-launcher", "Launch", "Load it again"],
  ["planets-and-orbits", "Let it go", "Take it back"],
  ["trolley-on-a-ramp", "Let it go", "Put it back"],
  ["collisions", "Let them go", "Put them back"],
  ["doppler-effect", "Let it go", "Put it back"],
  ["capacitor", "Turn the switch", "Switch off, and start again"],
] as const)
  test(`${id}, let go, moves at 30 fps or more on the benchmark phone`, async ({ page }, info) => {
    // ADR 0068: the apparatus is drawn again at every frame, with its graph.
    await openSim(page, id, id === "capacitor" ? "?look=charging" : "");
    // Its longest flight, with as many earlier launches behind it as it keeps.
    if (id === "projectile-launcher")
      for (const angle of ["50", "60", "70", "75", "80"]) {
        const aim = page.locator('[data-control="angle"] .sim-num');
        await aim.fill(angle);
        await aim.press("Enter");
        if (angle !== "80") await page.getByRole("button", { name: "Step", exact: true }).click();
        else await expect(page.locator(".pl-earlier")).toHaveCount(4);
      }
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
    // Slowed, so that a short run is still going when the frames are counted: each costs the same.
    if (["trolley-on-a-ramp", "collisions", "projectile-launcher"].includes(id))
      await page.getByRole("button", { name: "10× slower" }).click();
    await page.getByRole("button", { name: go, exact: true }).click();
    await expect(page.getByRole("button", { name: hold, exact: true })).toBeVisible();
    // Counted once the page has settled from opening.
    await page.waitForTimeout(3000);
    const fps = await framesPerSecond(page);
    info.annotations.push({ type: id, description: `${fps.toFixed(0)} fps` });
    // It was still going while they were counted.
    if (id === "projectile-launcher") await expect(page.locator(".pl-ball")).toBeVisible();
    if (id === "projectile-launcher") await expect(page.locator(".pl-mark")).toHaveCount(0);
    expect(fps).toBeGreaterThanOrEqual(30);
  });

for (const [what, query] of [
  // The globe, its lands and the satellite's path drawn on both sides of it.
  ["a satellite", "?c=earth&u=6.8&f=7.66"],
  ["a satellite further out", "?c=earth&u=42.2&f=3.07"],
  // With gravity off the view draws back from it at every frame.
  ["a planet with gravity off", "?v=31"],
] as const)
  test(`${what} moves at 30 fps or more on the benchmark phone`, async ({ page }, info) => {
    await openSim(page, "planets-and-orbits", query);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
    const off = what.endsWith("off");
    if (off) await page.getByRole("button", { name: "1 month/s" }).click();
    await page.getByRole("button", { name: "Let it go", exact: true }).click();
    await page.waitForTimeout(3000);
    if (off) {
      await page.getByRole("button", { name: "Turn gravity off" }).click();
      await page.waitForTimeout(1500);
    }
    const fps = await framesPerSecond(page);
    info.annotations.push({ type: what, description: `${fps.toFixed(0)} fps` });
    // It was still going while they were counted.
    await expect(page.locator(".sim-said")).not.toContainText("It went straight on");
    expect(fps).toBeGreaterThanOrEqual(30);
  });

test("a trolley pulled by a hanging mass moves at 30 fps or more on the benchmark phone", async ({
  page,
}, info) => {
  await openSim(page, "trolley-on-a-ramp", "?pull=50&load=1000&from=20");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
  await page.getByRole("button", { name: "4× slower" }).click();
  await page.getByRole("button", { name: "Let it go", exact: true }).click();
  await page.waitForTimeout(3000);
  const fps = await framesPerSecond(page);
  info.annotations.push({ type: "pulled trolley", description: `${fps.toFixed(0)} fps` });
  await expect(page.locator(".sim-said")).not.toContainText("landed");
  expect(fps).toBeGreaterThanOrEqual(30);
});

test("a siren faster than sound, with its most waves, moves at 30 fps or more on the benchmark phone", async ({
  page,
}, info) => {
  // The slowest of these and the highest note: the most waves on the track at once.
  await openSim(page, "doppler-effect", "?case=faster&vf=420&f=1000&d=45");
  await tool(page, "Measure the gaps").click();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
  await page.getByRole("button", { name: "30× slower" }).click();
  await page.getByRole("button", { name: "Let it go", exact: true }).click();
  // Counted near the end, when the waves fill the board.
  await page.waitForTimeout(7000);
  const fps = await framesPerSecond(page);
  info.annotations.push({ type: "faster than sound", description: `${fps.toFixed(0)} fps` });
  await expect(page.locator(".sim-said")).not.toContainText("in silence");
  expect(fps).toBeGreaterThanOrEqual(30);
});

for (const [tube, query] of [
  ["closed by water", "?l=83.7"],
  ["open at both ends", "?end=open&l=65.5"],
] as const)
  test(`the resonance tube, ${tube}, moves at 30 fps or more on the benchmark phone`, async ({
    page,
  }, info) => {
    // Its air moves from the moment it opens, here in a long column with both waves drawn.
    await openSim(page, "resonance-tube", query);
    await tool(page, "Two waves").click();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
    await page.waitForTimeout(3000);
    const fps = await framesPerSecond(page);
    info.annotations.push({ type: tube, description: `${fps.toFixed(0)} fps` });
    expect(fps).toBeGreaterThanOrEqual(30);
  });

test("the vibrating wire, driven in eight loops, is drawn 20 times a second or more on the benchmark phone", async ({
  page,
}, info) => {
  // It is drawn 30 times a second at most, on purpose (its live.tsx): slowed 1000 times, no eye tells.
  await openSim(page, "vibrating-string", "?by=vibrator&hz=1331.5");
  await tool(page, "Two waves").click();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
  await page.waitForTimeout(3000);
  const drawn = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let n = 0;
        const from = performance.now();
        const seen = new MutationObserver(() => n++);
        seen.observe(document.querySelector(".sn-live .sn-wire")!, { attributeFilter: ["d"] });
        setTimeout(() => {
          seen.disconnect();
          resolve((n * 1000) / (performance.now() - from));
        }, 3000);
      }),
  );
  info.annotations.push({ type: "vibrator", description: `${drawn.toFixed(0)} drawings a second` });
  expect(drawn).toBeGreaterThanOrEqual(20);
});

test("the metre rule, rocking with three loads, moves at 30 fps or more on the benchmark phone", async ({
  page,
}, info) => {
  await openSim(page, "metre-rule", "?o=120_20&b=60_70&g=60_90");
  await tool(page, "Turning effects").click();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
  await page.waitForTimeout(2500);
  await page.getByRole("button", { name: "Give it a push" }).click();
  // It rocks for longer than the frames are counted.
  const fps = await framesPerSecond(page);
  info.annotations.push({ type: "metre rule", description: `${fps.toFixed(0)} fps` });
  expect(fps).toBeGreaterThanOrEqual(30);
});

for (const [out, query] of [
  ["Waves meeting", "?y=1.4"],
  ["Two paths", "?s=grating&y=39"],
] as const)
  test(`the laser's light, ${out}, moves at 30 fps or more on the benchmark phone`, async ({
    page,
  }, info) => {
    await openSim(page, "laser-and-slits", query);
    await tool(page, out).click();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
    await page.waitForTimeout(3000);
    const fps = await framesPerSecond(page);
    info.annotations.push({ type: out, description: `${fps.toFixed(0)} fps` });
    expect(fps).toBeGreaterThanOrEqual(30);
  });

for (const [what, query] of [
  // The shortest waves, which need the finest picture, with all that can be drawn over them.
  ["two gaps", "?look=spread&n=2&a=1.5&f=20"],
  ["a hollow wall", "?look=bounce&w=hollow&t=10&f=20"],
] as const)
  test(`the ripple tank with ${what} moves at 30 fps or more, and answers a press within 200 ms, on the benchmark phone`, async ({
    page,
  }, info) => {
    test.setTimeout(60_000);
    await openSim(page, "ripple-tank", query);
    for (const name of ["Measure the waves", "Lines and angles"]) await tool(page, name).click();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
    await page.waitForTimeout(3000);
    const fps = await framesPerSecond(page);
    // New waves are worked out after the control has answered, so that is what is timed here.
    type Seen = { seen: { at: number; ms: number }[] };
    await page.evaluate(() => {
      const w = window as unknown as Seen;
      w.seen = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) w.seen.push({ at: e.startTime, ms: e.duration });
      }).observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
    });
    const rounds: number[] = [];
    for (let i = 0; i < 5; i++) {
      const from = await page.evaluate(() => performance.now());
      await page.locator('[data-control="depth"] button[aria-label="More by 0.5 mm"]').click();
      await page.waitForTimeout(1500);
      rounds.push(
        await page.evaluate(
          (since) =>
            Math.max(
              0,
              ...(window as unknown as Seen).seen.filter((e) => e.at >= since).map((e) => e.ms),
            ),
          from,
        ),
      );
    }
    const inp = [...rounds].sort((a, b) => a - b)[2]!;
    info.annotations.push(
      { type: what, description: `${fps.toFixed(0)} fps` },
      { type: "INP", description: `${inp} ms, the median of ${rounds.join(", ")} ms` },
    );
    expect(fps).toBeGreaterThanOrEqual(30);
    expect(inp).toBeLessThanOrEqual(200);
  });

for (const [what, id, query, control] of [
  [
    "electric field of three spheres",
    "electric-field",
    "?p=3_1&a=-6_-3_10&b=5_-3_-8&c=0_6_6",
    "q0",
  ],
  ["electric field of plates", "electric-field", "?look=plates&p=0_0&d=10&v=5000", "gap"],
  ["force on a wire", "force-on-a-wire", "?i=10&l=9&a=90&d=4", "gap"],
  ["magnet and coil", "magnet-and-coil", "?look=push&v=1&n=300", "turns"],
  ["a.c. circuit", "ac-circuit", "?f=225", "ohms"],
  ["hydrogen lines", "light-from-hydrogen", "?a=23.2&from=3&to=2", "angle"],
  ["bent beam", "electron-beam", "?gun=2&v=0.6&i=0.1", "current"],
  ["decaying source", "radioactive-decay", "?n=2000000&d=3", "distance"],
  ["photoelectric tube", "photoelectric-effect", "?w=250&p=10&v=1", "power"],
  ["melting ice", "ice-to-steam", "?p=300", "mass"],
  ["floating block", "floating-and-sinking", "?d=3", "height"],
] as const)
  test(`the ${what} answers a press within 200 ms on the benchmark phone`, async ({
    page,
  }, info) => {
    test.setTimeout(60_000);
    await openSim(page, id, query);
    if (id === "electric-field") await tool(page, "Equal volts").click();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
    await page.waitForTimeout(2000);
    type Seen = { seen: { at: number; ms: number }[] };
    await page.evaluate(() => {
      const w = window as unknown as Seen;
      w.seen = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) w.seen.push({ at: e.startTime, ms: e.duration });
      }).observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
    });
    const rounds: number[] = [];
    for (let i = 0; i < 5; i++) {
      const from = await page.evaluate(() => performance.now());
      await page.locator(`[data-control="${control}"] .sim-step`).nth(1).click();
      await page.waitForTimeout(1500);
      rounds.push(
        await page.evaluate(
          (since) =>
            Math.max(
              0,
              ...(window as unknown as Seen).seen.filter((e) => e.at >= since).map((e) => e.ms),
            ),
          from,
        ),
      );
    }
    const inp = [...rounds].sort((a, b) => a - b)[2]!;
    info.annotations.push({
      type: `${what}, INP`,
      description: `${inp} ms, the median of ${rounds.join(", ")} ms`,
    });
    expect(inp).toBeLessThanOrEqual(200);
  });

test("the circuit bench, full of parts, moves at 30 fps or more, and answers a press within 200 ms, on the benchmark phone", async ({
  page,
}, info) => {
  test.setTimeout(60_000);
  // Every row in use, with six cells, five lamps and charge in every gap.
  const board =
    "h00c-h10c-h20c-h30c-v00c-v40c-h01b-h11b-h21l-h31a-v01l-v11l-v41l-h02b-h12v50-h22b-h32l-v02l-v12l-v32l-v42l-h03b-h13r47-h23l-h33l";
  await openSim(page, "circuit-bench", `?on=${board}&at=h12&vm=12-22`);
  await tool(page, "Volts at posts").click();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: BENCHMARK_CPU });
  await page.waitForTimeout(2500);
  const fps = await framesPerSecond(page);
  type Seen = { seen: { at: number; ms: number }[] };
  await page.evaluate(() => {
    const w = window as unknown as Seen;
    w.seen = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.seen.push({ at: e.startTime, ms: e.duration });
    }).observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
  });
  const rounds: number[] = [];
  for (let i = 0; i < 5; i++) {
    const from = await page.evaluate(() => performance.now());
    await page.locator('[data-control="knob"] button[aria-label="More by 10 Ω"]').click();
    await page.waitForTimeout(1200);
    rounds.push(
      await page.evaluate(
        (since) =>
          Math.max(
            0,
            ...(window as unknown as Seen).seen.filter((e) => e.at >= since).map((e) => e.ms),
          ),
        from,
      ),
    );
  }
  const inp = [...rounds].sort((a, b) => a - b)[2]!;
  info.annotations.push(
    { type: "circuit bench", description: `${fps.toFixed(0)} fps` },
    { type: "INP", description: `${inp} ms, the median of ${rounds.join(", ")} ms` },
  );
  expect(fps).toBeGreaterThanOrEqual(30);
  expect(inp).toBeLessThanOrEqual(200);
});

for (const { name, id } of SIMS) {
  test(`the ${name}'s LCP over slow 4G is within budget`, async ({ page, browserName }, info) => {
    // Simulations (ADR 0049) share the lab's budget: the apparatus paints in 2.5 s on slow 4G.
    test.skip(browserName !== "chromium", "Network throttling needs the Chrome DevTools Protocol");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", SLOW_4G);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(`${WEB}/simulations/${id}`, { waitUntil: "load" });
    const lcp = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const last = entries[entries.length - 1];
            if (last) resolve(last.startTime);
          }).observe({ type: "largest-contentful-paint", buffered: true });
        }),
    );
    info.annotations.push({ type: "LCP", description: `${Math.round(lcp)} ms` });
    expect(lcp).toBeLessThanOrEqual(LCP_BUDGET_MS);
  });
}

// The string draws the most parts; the tube draws the most each frame, with the air inside it.
for (const [name, id, control] of [
  ["vibrating string", "vibrating-string", "length"],
  ["resonance tube", "resonance-tube", "air"],
] as const)
  test(`the ${name} answers a press within 200 ms on the benchmark phone (INP)`, async ({
    page,
  }, info) => {
    // Five rounds with the processor at a sixth of its speed take most of a minute.
    test.setTimeout(90_000);
    await page.goto(`${WEB}/simulations/${id}`, { waitUntil: "load" });
    await expect(page.locator(".sim-bench .iso-stage svg").first()).toBeAttached();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
    type Seen = { seen: { at: number; ms: number }[] };
    await page.evaluate(() => {
      const w = window as unknown as Seen;
      w.seen = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) w.seen.push({ at: e.startTime, ms: e.duration });
      }).observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
    });
    // CSS locators, not role queries: at 6× a role query walks the drawing's thousands of nodes
    // inside the very press being timed, and that is Playwright's time, not the page's.
    // Five rounds, and the median held to the budget, as the bob's test does: one round's slowest
    // press moves by tens of milliseconds with whatever else the computer is doing.
    const rounds: number[] = [];
    for (let i = 0; i < 5; i++) {
      const from = await page.evaluate(() => performance.now());
      await page.locator('[data-control="strike"] button').click();
      await page.locator(`[data-control="${control}"] button[aria-label="More by 1 cm"]`).click();
      await page.locator(".sim-tray button").last().click();
      await page.locator('[data-more="readings"] summary').click();
      await page.waitForTimeout(1000);
      rounds.push(
        await page.evaluate(
          (since) =>
            Math.max(
              0,
              ...(window as unknown as Seen).seen.filter((e) => e.at >= since).map((e) => e.ms),
            ),
          from,
        ),
      );
      // Back to where the round began, so each round draws the same opening.
      await page.locator('[data-more="readings"] summary').click();
      await page.waitForTimeout(300);
    }
    const inp = [...rounds].sort((a, b) => a - b)[2]!;
    info.annotations.push({
      type: "INP",
      description: `${Math.round(inp)} ms, the median of five rounds (${rounds.map(Math.round).join(", ")} ms)`,
    });
    expect(inp).toBeLessThanOrEqual(200);
  });
