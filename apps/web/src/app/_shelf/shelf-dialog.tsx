"use client";
// The shelf (LabRoom and simulations boards): every experiment, or every simulation, in one list
// with its picture, found by its name or topic. The two areas share it, so both keep the same way
// of moving from one thing to the next however many are added. The list has no headings, so it goes from
// A to Z by name, not topic by topic.
import { cn, type Topic } from "@pa/ui";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@pa/ui/components/dialog";
import { SearchIcon, XIcon } from "@pa/ui/icons";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { finds } from "../_topics/find";
import { byName } from "../_topics/order";

export interface ShelfItem {
  readonly id: string;
  readonly name: string;
  /** One line on what it is for. */
  readonly aim: string;
  /** More words that find it, which are not on it. */
  readonly find?: string;
  readonly topic: Topic;
  readonly href: string;
  /** Its picture: a drawing or an image, which fills the box it is given. */
  readonly picture: ReactNode;
  /** The line under it: how far the student is, or "You are here". */
  readonly foot: string;
}

export interface ShelfWords {
  readonly title: string;
  readonly close: string;
  readonly search: string;
  readonly topics: string;
  readonly all: string;
  readonly topic: (topic: Topic) => string;
  readonly none: (find: string) => string;
}

export function ShelfDialog({
  kind,
  items,
  current,
  open,
  onOpenChange,
  words,
  footer,
}: {
  /** "experiment" or "simulation": marks the dialog. */
  kind: string;
  /** In the order of their topics, which is the order the topics are offered in. */
  items: readonly ShelfItem[];
  current: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  words: ShelfWords;
  footer?: ReactNode;
}) {
  const [find, setFind] = useState("");
  const [topic, setTopic] = useState<Topic>();
  const topics = [...new Set(items.map((e) => e.topic))];
  const shown = items
    .filter(
      (e) =>
        (!topic || e.topic === topic) &&
        finds(find, {
          find: `${e.name} ${e.aim} ${e.find ?? ""}`,
          topicName: words.topic(e.topic),
        }),
    )
    .sort((a, b) => byName(a.name, b.name));
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) {
          setFind("");
          setTopic(undefined);
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        data-shelf={kind}
        className="top-0 flex max-h-dvh translate-y-0 flex-col gap-0 overflow-hidden p-0 text-sm duration-300 sm:max-w-none data-open:zoom-in-100 data-open:slide-in-from-top-8 data-closed:slide-out-to-top-8 motion-reduce:animate-none max-w-none"
      >
        <header className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-border px-4 py-3.5 md:px-7">
          <DialogTitle className="font-display text-2xl font-bold">{words.title}</DialogTitle>
          <label className="flex h-11 min-w-52 flex-1 items-center gap-2 border border-input px-3 has-focus-visible:outline-2 has-focus-visible:outline-ring sm:max-w-80">
            <SearchIcon className="size-4 text-muted-foreground" aria-hidden />
            <input
              type="search"
              aria-label={words.search}
              placeholder={words.search}
              value={find}
              onChange={(e) => setFind(e.target.value)}
              className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </label>
          <div role="group" aria-label={words.topics} className="flex flex-wrap gap-1.5">
            {[undefined, ...topics].map((x) => (
              <button
                key={x ?? "all"}
                type="button"
                aria-pressed={topic === x}
                onClick={() => setTopic(x)}
                className={cn(
                  "flex h-11 items-center gap-2 border px-3.5 font-medium focus-visible:outline-2 focus-visible:outline-ring",
                  topic === x
                    ? "border-foreground bg-foreground text-background"
                    : "border-input hover:bg-raised",
                )}
              >
                {x && (
                  <span
                    aria-hidden
                    className="size-2.5"
                    style={{ background: `var(--pa-topic-${x})` }}
                  />
                )}
                {x ? words.topic(x) : words.all}
              </button>
            ))}
          </div>
          <span className="hidden flex-1 lg:block" />
          <DialogClose
            aria-label={words.close}
            className="ml-auto flex size-11 items-center justify-center text-soft hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring max-md:absolute max-md:top-2.5 max-md:right-2"
          >
            <XIcon className="size-5" aria-hidden />
          </DialogClose>
        </header>
        <div className="overflow-y-auto">
          <ul
            aria-label={words.title}
            className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,360px),1fr))] overflow-hidden p-0"
          >
            {shown.map((e) => (
              <li key={e.id} className="shadow-[0_0_0_1px_var(--border)]">
                <Link
                  href={e.href}
                  aria-current={e.id === current ? "page" : undefined}
                  onClick={() => onOpenChange(false)}
                  className="group flex h-full flex-col gap-1 p-5 hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring aria-[current=page]:bg-raised"
                >
                  <span
                    aria-hidden
                    className="flex h-40 items-center justify-center overflow-hidden [&>svg]:h-full *:max-w-full [&>svg]:overflow-visible *:transition-transform *:duration-500 *:ease-out group-hover:*:scale-[1.04] motion-reduce:*:transition-none"
                  >
                    {e.picture}
                  </span>
                  <span className="mt-2 flex items-baseline gap-2 text-base font-semibold">
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0"
                      style={{ background: `var(--pa-topic-${e.topic})` }}
                    />
                    {e.name}
                  </span>
                  <span className="text-soft">{e.aim}</span>
                  <span className="mt-auto pt-2 font-mono text-xs text-muted-foreground">
                    {e.foot}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p role="status" className={cn("m-0 px-7", shown.length === 0 && "py-12 text-base")}>
            {shown.length === 0 && words.none(find.trim())}
          </p>
          {footer && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-4 py-4 md:px-7">
              {footer}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
