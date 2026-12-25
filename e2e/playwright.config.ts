import { defineConfig, devices } from "@playwright/test";

// A production build on its own port, so the gates never hit a running dev server. Set
// E2E_WEB_PORT to run beside another checkout's server on the same machine: locally an existing
// server is reused, so a shared port would test the other checkout's code.
const WEB_PORT = process.env.E2E_WEB_PORT ?? "3100";
export const WEB = `http://localhost:${WEB_PORT}`;

const ci = Boolean(process.env.CI);

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: ci,
  // No retries: a test that passes on its second try has a bug, in the test or the app. Find it.
  retries: 0,
  // In CI each machine writes its part as a blob; the last job puts them together (ADR 0067).
  reporter: ci ? [["github"], ["blob"]] : "list",
  // A failed test keeps its trace: every action, the page before and after it, the console and the
  // network. Not the film strip: every test paid to record it, and only a failed one keeps its trace.
  use: {
    trace: { mode: "retain-on-failure", screenshots: false, snapshots: true, sources: true },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /performance.spec/ },
    { name: "phone", use: { ...devices["Pixel 7"] }, testIgnore: /performance.spec/ },
    // Load-time budgets are measured alone, after everything else, so other tests running in
    // parallel cannot slow the page being timed.
    {
      name: "performance",
      use: { ...devices["Pixel 7"] },
      testMatch: /performance.spec/,
      dependencies: ["desktop", "phone"],
    },
  ],
  webServer: {
    command: `bunx next start --port ${WEB_PORT}`,
    cwd: "../apps/web",
    url: WEB,
    reuseExistingServer: !ci,
  },
});
