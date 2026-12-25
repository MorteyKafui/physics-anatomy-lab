import type { NextConfig } from "next";

import { securityHeaders } from "@pa/security";

const nextConfig: NextConfig = {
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
