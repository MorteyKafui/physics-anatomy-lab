"use client";

import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import type { Topic } from "@pa/ui";
import { useState, type ReactNode } from "react";

import { KeepOffline } from "./keep-offline";

export interface FilterCard {
  id: string;
  topic: Topic;
  node: ReactNode;
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]";

/**
 * The topic chips and the cards (Simulations.dc.html): a chip for each topic that has a
 * simulation, with how many, and All. The frame takes the topic's colour. Without JavaScript every
 * card shows.
 */
export function TopicFilter({ cards, intro }: { cards: FilterCard[]; intro: ReactNode }) {
  const [topic, setTopic] = useState<Topic | "all">("all");
  const topics = [...new Set(cards.map((c) => c.topic))];
  const chips = [
    { id: "all" as const, name: t("page.all"), count: cards.length },
    ...topics.map((tp) => ({
      id: tp,
      name: t(`page.topic.${tp}` as MessageKey),
      count: cards.filter((c) => c.topic === tp).length,
    })),
  ];
  const hue = topics.length === 1 ? topics[0] : undefined;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        {intro}
        <div role="group" aria-label={t("page.filter")} className="flex flex-wrap gap-1.5">
          {chips.map((c) => {
            const on = topic === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setTopic(c.id)}
                className={`inline-flex cursor-pointer items-center gap-0.5 border px-3 py-2 text-sm font-medium ${
                  on
                    ? "border-[var(--pa-on-paper)] bg-[var(--pa-on-paper)] text-[var(--pa-paper)]"
                    : "border-[var(--pa-paper-line)] bg-white text-[var(--pa-on-paper)]"
                } ${focus}`}
              >
                {c.id !== "all" && (
                  <span
                    aria-hidden="true"
                    className="mr-1.5 inline-block size-2"
                    style={{ background: `var(--pa-topic-${c.id})` }}
                  />
                )}
                {c.name}
                <span className="ml-1 font-mono text-xs opacity-70">{c.count}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div
        className="p-2.5"
        style={{
          background: hue
            ? `linear-gradient(100deg, color-mix(in srgb, var(--pa-topic-${hue}) 50%, transparent), color-mix(in srgb, var(--pa-topic-${hue}) 25%, transparent))`
            : "var(--pa-paper-2)",
        }}
      >
        <ul
          aria-label={t("page.title")}
          className="m-0 grid list-none grid-cols-3 gap-2.5 p-0 max-[980px]:grid-cols-1"
        >
          {cards.map((c) => (
            <li key={c.id} hidden={topic !== "all" && topic !== c.topic} className="min-w-0">
              {c.node}
            </li>
          ))}
        </ul>
      </div>
      <KeepOffline topic={topic} />
    </>
  );
}
