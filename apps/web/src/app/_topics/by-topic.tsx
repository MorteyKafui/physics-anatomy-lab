"use client";

import { useSearchParams } from "next/navigation";
import {
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { finds } from "./find";
import "./by-topic.css";

/** One card, drawn on the server, and what finds it. */
export interface TopicItem {
  readonly id: string;
  readonly topic: string;
  /** Every word it is found by but its topic's name. */
  readonly find: string;
  readonly node: ReactNode;
}

export interface TopicWords {
  readonly title: string;
  readonly filter: string;
  readonly all: string;
  /** "Find a simulation". */
  readonly search: string;
  readonly clear: string;
  readonly showAll: string;
  /** With {find} where what was typed goes. */
  readonly none: string;
  readonly noneHere: string;
  /** With {n} where the number found goes. */
  readonly one: string;
  readonly found: string;
}

/**
 * The Experiments and the Simulations page (design/mockups/redesign/experiments.html and
 * simulations.html): a section for each topic, in the order of the header's menu, a button for each,
 * and a search box over everything. A row of cards is always filled: three share it, two share it,
 * and one lies across it. ?topic=heat in the address opens on that topic. Without JavaScript every
 * card shows.
 */
export function ByTopic({
  topics,
  items,
  words,
  children,
}: {
  topics: readonly {
    readonly id: string;
    readonly name: string;
    /** What is said where a topic has nothing yet. */
    readonly soon: string;
  }[];
  items: readonly TopicItem[];
  words: TopicWords;
  children?: ReactNode;
}) {
  const [topic, setTopic] = useState("all");
  const [find, setFind] = useState("");
  const box = useRef<HTMLInputElement>(null);
  const id = useId();

  const shown = (i: TopicItem) =>
    (topic === "all" || i.topic === topic) &&
    finds(find, { find: i.find, topicName: topics.find((x) => x.id === i.topic)?.name ?? "" });
  const count = items.filter(shown).length;

  const pick = (to: string) => {
    setTopic(to);
    const url = new URL(window.location.href);
    if (to === "all") url.searchParams.delete("topic");
    else url.searchParams.set("topic", to);
    window.history.replaceState(null, "", url);
  };
  const clear = () => {
    setFind("");
    box.current?.focus();
  };
  const nothing =
    find.trim() === ""
      ? (topics.find((x) => x.id === topic)?.soon ?? "")
      : (topic === "all" ? words.none : words.noneHere).replace("{find}", find.trim());

  return (
    <>
      <Suspense fallback={null}>
        <TopicFromUrl topics={topics} onTopic={setTopic} />
      </Suspense>
      <div className="bt-head">
        <h1>{words.title}</h1>
        <div className="bt-find">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            ref={box}
            type="text"
            role="searchbox"
            aria-label={words.search}
            placeholder={words.search}
            autoComplete="off"
            value={find}
            onChange={(e) => setFind(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") clear();
            }}
          />
          {find && (
            <button type="button" aria-label={words.clear} onClick={clear}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M5 5l14 14M19 5 5 19" />
              </svg>
            </button>
          )}
        </div>
        <div role="group" aria-label={words.filter} className="bt-chips">
          {[{ id: "all", name: words.all }, ...topics].map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={topic === c.id}
              onClick={() => pick(c.id)}
              style={hueOf(c.id)}
            >
              {c.id !== "all" && <i aria-hidden="true" />}
              {c.name}
            </button>
          ))}
        </div>
      </div>
      {children}
      <p role="status" className="sr-only">
        {find.trim() !== "" &&
          count > 0 &&
          (count === 1 ? words.one : words.found.replace("{n}", String(count)))}
      </p>
      <div className="bt-topics">
        {topics.map((x) => {
          const own = items.filter((i) => i.topic === x.id);
          const n = own.filter(shown).length;
          if (own.length === 0) return null;
          let at = 0;
          return (
            <section
              key={x.id}
              data-topic={x.id}
              aria-labelledby={`${id}-${x.id}`}
              hidden={n === 0}
              style={hueOf(x.id)}
            >
              <h2 id={`${id}-${x.id}`}>
                <i aria-hidden="true" />
                {x.name}
              </h2>
              <ul>
                {own.map((i) => {
                  const on = shown(i);
                  return (
                    <li
                      key={i.id}
                      data-card={i.id}
                      hidden={!on}
                      data-share={on ? shareOf(at++, n) : undefined}
                    >
                      {i.node}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      {count === 0 && (
        <div className="bt-none">
          <p role="status">{nothing}</p>
          <button
            type="button"
            onClick={() => {
              pick("all");
              clear();
            }}
          >
            {words.showAll}
          </button>
        </div>
      )}
    </>
  );
}

const hueOf = (topic: string) => ({ "--bt-hue": `var(--pa-topic-${topic})` }) as CSSProperties;

/**
 * How much of its row the card at `i` of `n` takes: a third, or, in a last row that three do not
 * fill, a half or the whole of it. Four are two rows of two.
 */
export function shareOf(i: number, n: number): "third" | "half" | "whole" {
  if (n === 4) return "half";
  const left = n % 3;
  if (left === 0 || i < n - left) return "third";
  return left === 1 ? "whole" : "half";
}

/** Follows ?topic= in the address, so a header link to a topic shows only its cards. */
function TopicFromUrl({
  topics,
  onTopic,
}: {
  topics: readonly { readonly id: string }[];
  onTopic: (topic: string) => void;
}) {
  const wanted = useSearchParams().get("topic");
  useEffect(() => {
    onTopic(topics.some((x) => x.id === wanted) ? wanted! : "all");
  }, [wanted, topics, onTopic]);
  return null;
}
