import type { MetadataRoute } from "next";

import { absolute } from "./site";

/**
 * Every search engine and AI agent may read the site. The lab's screens are tools, not pages to
 * find: they stay out of results with a `noindex` header (next.config.ts), which a crawler can only
 * see on a page it may open, so they are not disallowed here (ADR 0072). The old account and class paths only redirect home
 * (ADR 0050), and stay disallowed so search engines drop them.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/teach", "/account", "/sign-in", "/join", "/api/"],
    },
    sitemap: absolute("/sitemap.xml"),
  };
}
