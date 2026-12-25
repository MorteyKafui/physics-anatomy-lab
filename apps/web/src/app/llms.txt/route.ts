import { t } from "@pa/i18n";
import "@pa/i18n/catalogue";
import "@pa/i18n/people";
import "@pa/i18n/seo";
import "@pa/i18n/simulations";

import { CATALOGUE } from "../experiments/catalogue";
import { page } from "../experiments/seo";
import { CARDS } from "../simulations/catalogue";
import { simulationWords } from "../simulations/seo";
import { absolute, SITE_NAME } from "../site";

export const dynamic = "force-static";

const line = (name: string, path: string, text: string) =>
  `- [${name}](${absolute(path)}): ${text}`;

/**
 * The site in short, for AI agents that read /llms.txt (llmstxt.org; ADR 0072). An optional
 * extra: Google Search does not use it. Written from the site's own lists, so it cannot fall behind.
 */
export function GET() {
  const text = [
    `# ${SITE_NAME}`,
    `> ${t("seo.home.description")}`,
    t("seo.llms.about"),
    `## ${t("catalogue.title")}`,
    CATALOGUE.map((e) => line(e.title, page(e.id), e.aim)).join("\n"),
    `## ${t("page.title")}`,
    CARDS.map((c) => {
      const { name, text: about } = simulationWords(c.id);
      return line(name, c.href, about);
    }).join("\n"),
    `## ${t("seo.llms.more")}`,
    [
      line(t("people.about.title"), "/about", t("people.about.description")),
      line(t("people.contribute.title"), "/contribute", t("seo.contribute.description")),
      line(t("seo.privacy.title"), "/privacy", t("seo.privacy.description")),
    ].join("\n"),
  ].join("\n\n");
  return new Response(`${text}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
