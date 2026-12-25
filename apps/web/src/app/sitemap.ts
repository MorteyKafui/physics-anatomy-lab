import type { MetadataRoute } from "next";

import { CATALOGUE } from "./experiments/catalogue";
import { page } from "./experiments/seo";
import { SIMULATIONS_HREF } from "./_landing/simulations";
import { CARDS } from "./simulations/catalogue";
import { absolute } from "./site";

/**
 * The pages search engines should find (experiment pages brief, decision 7): the landing page,
 * the experiments, the simulations, the people pages, and the draft Terms and Privacy. The lab's own
 * screens are left out. There is no `lastmod`: search engines ignore dates they cannot trust, and
 * nothing here records when a page's words last changed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absolute("/") },
    { url: absolute("/experiments") },
    { url: absolute(SIMULATIONS_HREF) },
    { url: absolute("/exam") },
    ...CATALOGUE.map((e) => ({ url: absolute(page(e.id)) })),
    ...CARDS.map((c) => ({ url: absolute(c.href), images: [absolute(c.picture)] })),
    ...["/about", "/partners", "/contribute", "/donate"].map((p) => ({ url: absolute(p) })),
    { url: absolute("/terms") },
    { url: absolute("/privacy") },
  ];
}
