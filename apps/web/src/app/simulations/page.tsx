import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/landing";
import "@pa/i18n/simulations";
import { topicHue, type Topic } from "@pa/ui";
import type { Metadata } from "next";

import { SiteFrame } from "../experiments/site-frame";
import { ByTopic } from "../_topics/by-topic";
import { TopicCard } from "../_topics/topic-card";
import { absolute } from "../site";
import { CARDS } from "./catalogue";
import { NotOnDevice } from "./not-on-device";

export const metadata: Metadata = {
  title: `${t("page.title")} · Physics Anatomy`,
  description: t("page.lede"),
  alternates: { canonical: absolute("/simulations") },
};

/** The topics that have a simulation, in the order of the header's menu. */
const TOPICS = (Object.keys(topicHue) as Topic[]).filter((id) => CARDS.some((c) => c.topic === id));
const topicName = (id: Topic) => t(`page.topic.${id}` as MessageKey);

/** The Simulations page (design/mockups/redesign/simulations.html): every simulation, by topic. */
export default function SimulationsPage() {
  return (
    <SiteFrame current="page" area="simulations">
      <div className="bt-page">
        <ByTopic
          topics={TOPICS.map((id) => ({ id, name: topicName(id), soon: "" }))}
          words={{
            title: t("page.title"),
            filter: t("page.filter"),
            all: t("page.all"),
            search: t("page.search"),
            clear: t("page.clear"),
            showAll: t("page.showAll"),
            none: t("page.none", { find: "{find}" }),
            noneHere: t("page.noneHere", { find: "{find}" }),
            one: t("page.foundOne"),
            found: t("page.found", { n: "{n}" }),
          }}
          items={CARDS.map((card) => {
            const title = t(`sim.name.${card.id}` as MessageKey);
            const text = t(`page.card.${card.id}.text` as MessageKey);
            const words = t(`page.card.${card.id}.find` as MessageKey);
            // Those in the first topic are seen as the page opens; the rest wait to be scrolled to.
            const first = card.topic === TOPICS[0];
            return {
              id: card.id,
              topic: card.topic,
              find: `${title} ${text} ${topicName(card.topic)} ${words}`.toLowerCase(),
              node: (
                <TopicCard
                  id={card.id}
                  href={card.href}
                  title={title}
                  text={text}
                  picture={
                    // Small already, and trimmed to the drawing (card-pictures.mjs).
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={card.picture}
                      alt={t(`page.card.${card.id}.figure` as MessageKey)}
                      width={800}
                      height={580}
                      loading={first ? "eager" : "lazy"}
                      fetchPriority={first ? "high" : "auto"}
                      decoding="async"
                      data-fill={card.id === "planets-and-orbits" ? "" : undefined}
                    />
                  }
                />
              ),
            };
          })}
        >
          <NotOnDevice />
        </ByTopic>
      </div>
    </SiteFrame>
  );
}
