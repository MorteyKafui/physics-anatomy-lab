import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { WEB } from "../playwright.config";

// docs/security/asvs-review-brief.md: every page carries a Content Security Policy with a nonce of
// its own, and the fixed security headers; no page breaks the policy. The policy is enforced, so a
// break also fails the tests of whatever it stopped; the browser's violation events are collected
// here as well, because a blocked image or font may not show on screen.

const CSP = "content-security-policy";

/** Every page the service worker can keep: the web app's own list, and each simulation (ADR 0066). */
async function webPages(): Promise<string[]> {
  const sw = await readFile(new URL("../../apps/web/public/sw.js", import.meta.url), "utf8");
  const urls = [...sw.matchAll(/"url":"(\/[^"]*)"/g)].map((m) => m[1]!);
  const { simulations } = JSON.parse(
    await readFile(new URL("../../apps/web/.next/simulation-packs.json", import.meta.url), "utf8"),
  ) as { simulations: Record<string, string[]> };
  return [...urls, ...Object.values(simulations).flat()].filter(
    (u) => !/^\/(_next|fonts|icons)\/|\.(ico|svg|webmanifest)$|-icon$/.test(u),
  );
}

const nonceOf = (policy: string) => /'nonce-([^']+)'/.exec(policy)?.[1];

/** Collects the page's CSP violations, from before its first script runs. */
async function watchViolations(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { __violations: string[] }).__violations = seen;
    document.addEventListener("securitypolicyviolation", (e) =>
      seen.push(`${e.effectiveDirective} blocked ${e.blockedURI || "inline"}`),
    );
  });
  return () =>
    page.evaluate(() => (window as unknown as { __violations: string[] }).__violations ?? []);
}

test("the fixed security headers are on pages and files", async ({ request }) => {
  for (const path of ["/", "/lab/simple-pendulum", "/icon.svg", "/sw.js"]) {
    const h = (await request.get(WEB + path)).headers();
    expect(h["strict-transport-security"], path).toBe("max-age=63072000; includeSubDomains");
    expect(h["x-content-type-options"], path).toBe("nosniff");
    expect(h["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(h["x-frame-options"], path).toBe("DENY");
    expect(h["cross-origin-opener-policy"], path).toBe("same-origin");
    expect(h["permissions-policy"], path).toContain("microphone=()");
  }
});

test("every page has a nonce of its own, and every script it sends carries it", async ({
  request,
}) => {
  // Two renders of every page; about 9 s alone, much longer with the whole suite running.
  test.setTimeout(180_000);
  const pages = await webPages();
  expect(pages.length).toBeGreaterThan(40); // 48 when the account and teacher pages went (ADR 0050)
  for (const path of pages) {
    const first = await request.get(WEB + path);
    const second = await request.get(WEB + path);
    const policy = first.headers()[CSP];
    expect(policy, path).toContain("'strict-dynamic'");
    expect(policy, path).toContain("frame-ancestors 'none'");
    const nonce = nonceOf(policy!);
    expect(nonce, path).toBeTruthy();
    expect(nonceOf(second.headers()[CSP]!), path).not.toBe(nonce);

    // Every executable script in the HTML has this response's nonce; JSON-LD is data, not code.
    const html = await first.text();
    const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]!);
    const executable = scripts.filter((attrs) => !/type="application\/ld\+json"/.test(attrs));
    expect(executable.length, path).toBeGreaterThan(0);
    for (const attrs of executable) expect(attrs, path).toContain(`nonce="${nonce}"`);
  }
});

test("no request can ask for a page without the policy, and a missing page has it too", async ({
  request,
}) => {
  // A page answered to a prefetch may be the one the visitor is shown.
  for (const header of ["purpose", "sec-purpose", "next-router-prefetch"]) {
    const value = header === "next-router-prefetch" ? "1" : "prefetch";
    const page = await request.get(`${WEB}/lab/simple-pendulum`, { headers: { [header]: value } });
    expect(nonceOf(page.headers()[CSP] ?? ""), header).toBeTruthy();
  }
  for (const path of ["/nothing", "/icons/nothing", "/fonts/nothing", "/api/nothing"]) {
    const missing = await request.get(WEB + path);
    expect(missing.status(), path).toBe(404);
    expect(nonceOf(missing.headers()[CSP] ?? ""), path).toBeTruthy();
    expect(missing.headers()["x-powered-by"], path).toBeUndefined();
  }
});

test("a share link cannot put anything on a simulation's page", async ({ page }) => {
  test.setTimeout(240_000);
  const hostile = `"><img src=x onerror=window.__hit=1><script>window.__hit=1</script>`;
  const ids = (await webPages()).filter((u) => u.startsWith("/simulations/"));
  expect(ids.length).toBeGreaterThan(20);
  for (const path of ids) {
    await page.goto(WEB + path);
    // The names of its own controls, as its share link writes them.
    const names = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("[data-control]")].map((e) => e.dataset.control!),
    );
    const query = new URLSearchParams(
      [...names, "look", "c", "build", "topic", "step"].map((n) => [n, hostile]),
    );
    await page.goto(`${WEB}${path}?${query}`);
    await expect(page.locator("h1").first(), path).toBeAttached();
    expect(await page.locator("img[src='x']").count(), path).toBe(0);
    expect(
      await page.evaluate(() => (window as unknown as { __hit?: number }).__hit),
      path,
    ).toBeUndefined();
  }
});

test("no page may frame another site", async ({ request }) => {
  const frames = async (path: string) =>
    /frame-src ([^;]+)/.exec((await request.get(WEB + path)).headers()[CSP]!)?.[1];
  expect(await frames("/")).toBe("'none'");
  expect(await frames("/lab/simple-pendulum")).toBe("'none'");
});

test("no page of the web app breaks the policy as it loads", async ({ page }) => {
  test.setTimeout(240_000);
  const violations = await watchViolations(page);
  for (const path of await webPages()) {
    await page.goto(WEB + path, { waitUntil: "networkidle" });
    expect(await violations(), path).toEqual([]);
  }
});

test("the site passes nothing on to a server: the old API routes are not found", async ({
  request,
}) => {
  // The API is gone (ADR 0050); the web app no longer forwards /api to anything.
  for (const path of ["/api/admin/me", "/api/ai/status", "/api/usage/events"]) {
    expect((await request.get(WEB + path)).status(), path).toBe(404);
  }
});
