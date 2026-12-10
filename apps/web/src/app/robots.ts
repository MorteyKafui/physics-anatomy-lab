import type { MetadataRoute } from "next";

import { absolute } from "./site";

/**
 * Search engines may read the public pages; the lab's screens are tools, not pages to find
 * (experiment pages brief, decision 7). The old account and class paths only redirect home
 * (ADR 0050), and stay disallowed so search engines drop them.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/lab/", "/teach", "/account", "/sign-in", "/join", "/api/"],
    },
    sitemap: absolute("/sitemap.xml"),
  };
}
