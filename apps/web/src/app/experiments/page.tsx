import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/catalogue";
import { topicHue, type Topic } from "@pa/ui";
import type { Metadata } from "next";
import Link from "next/link";

import { ByTopic } from "../_topics/by-topic";
import { TopicCard } from "../_topics/topic-card";
import { absolute } from "../site";
import { CATALOGUE, labLinks } from "./catalogue";
import { page } from "./seo";
import { SiteFrame } from "./site-frame";

export const metadata: Metadata = {
  title: `${t("catalogue.title")} · Physics Anatomy`,
  description: t("catalogue.lede"),
  alternates: { canonical: absolute("/experiments") },
};

/** Every topic in the master plan, in the order of the header's menu: a button each, even before it has one. */
const TOPICS = Object.keys(topicHue) as Topic[];
const topicName = (id: Topic) => t(`catalogue.topic.${id}` as MessageKey);

/** The Experiments page (design/mockups/redesign/experiments.html): every lab that exists, by topic. */
export default function ExperimentsPage() {
  return (
    <SiteFrame current="page">
      <div className="bt-page">
        <ByTopic
          topics={TOPICS.map((id) => ({
            id,
            name: topicName(id),
            soon: t("practicals.soon", { topic: topicName(id).toLowerCase() }),
          }))}
          words={{
            title: t("catalogue.title"),
            filter: t("practicals.filter"),
            all: t("practicals.all"),
            search: t("practicals.search"),
            clear: t("practicals.clear"),
            showAll: t("practicals.showAll"),
            none: t("practicals.none", { find: "{find}" }),
            noneHere: t("practicals.noneHere", { find: "{find}" }),
            one: t("practicals.foundOne"),
            found: t("practicals.found", { n: "{n}" }),
          }}
          items={CATALOGUE.map((e) => ({
            id: e.id,
            topic: e.topic,
            find: `${e.title} ${e.aim} ${topicName(e.topic)} ${t(`practicals.find.${e.id}` as MessageKey)}`.toLowerCase(),
            node: (
              <TopicCard
                id={e.id}
                href={labLinks(e.id).open}
                title={e.title}
                text={e.aim}
                picture={
                  // On paper, so the line drawing is light on the light card (packages/apparatus
                  // figure tokens).
                  <svg
                    data-figure="paper"
                    viewBox={e.card.figure.viewBox}
                    role="img"
                    aria-label={t(`practicals.figure.${e.id}` as MessageKey)}
                  >
                    {e.card.figure.draw()}
                  </svg>
                }
                more={
                  // Above the title's stretched link, so it opens the experiment's page, not the lab.
                  <Link
                    prefetch={false}
                    href={page(e.id)}
                    aria-label={t("practicals.readMoreLabel", { title: e.title })}
                    className="bt-more"
                  >
                    {t("practicals.readMore")}
                  </Link>
                }
              />
            ),
          }))}
        />
      </div>
    </SiteFrame>
  );
}
