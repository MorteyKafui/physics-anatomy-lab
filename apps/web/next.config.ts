import type { NextConfig } from "next";

import { securityHeaders } from "@pa/security";

/** Where the site is being tried out. Set SITE_URL in Cloudflare once it has its own domain. */
const TRIAL = "https://physics-anatomy-lab.morteykafui.workers.dev";
// Cloudflare's builds say that they are (WORKERS_CI). Any other build keeps to localhost.
const address = process.env.SITE_URL || (process.env.WORKERS_CI ? TRIAL : undefined);

const nextConfig: NextConfig = {
  // The site's address is fixed when it is built (src/app/site.ts): a Worker has no build variables.
  env: address ? { SITE_URL: address } : {},
  // Nobody needs to be told what the site runs on.
  poweredByHeader: false,
  // CI's browser-test machines each build the same commit, and set this to leave the type check to
  // the jobs that do it (.github/workflows/ci.yml). Every other build, a deploy's too, checks.
  typescript: { ignoreBuildErrors: process.env.SKIP_BUILD_TYPES === "1" },
  // Workspace packages ship TypeScript source; Next compiles them.
  transpilePackages: ["@pa/ui", "@pa/apparatus", "@pa/security"],
  // Metadata arrives with each page, never streamed after it. Pages render on each request
  // (ADR 0046), and a streamed title leaves a navigation briefly without one (WCAG 2.4.2).
  htmlLimitedBots: /.*/,
  turbopack: {
    // `import text from "./file.md?raw"` bundles a file's text (src/raw.d.ts). Pages render on
    // each request for their CSP nonce, and the server has no files to read.
    rules: {
      "*.md": { condition: { query: "?raw" }, type: "text" },
      "*.yml": { condition: { query: "?raw" }, type: "text" },
      // The PDF font library, without the tables of encodings no report uses (scripts/).
      "**/@pdf-lib/fontkit/dist/*.js": { loaders: ["./scripts/trim-fontkit.cjs"] },
    },
  },
  // The headers that are the same everywhere; the CSP, new on every page, is set in src/proxy.ts.
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders() },
      // The lab's screens are tools, not pages to find: out of search results (src/app/robots.ts).
      { source: "/lab/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};

export default nextConfig;
