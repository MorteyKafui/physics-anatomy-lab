"use client";
// The experiment shelf (LabRoom board): every experiment in one list with its picture, found by
// its name or topic, with how far the student is in each on this device. It loads, with its
// pictures, the first time it is opened. It lists the catalogue, so a new experiment is on it.
import { coachProjection, replay, type Step } from "@pa/engine";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/lab-room";
import { cn, type Topic } from "@pa/ui";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@pa/ui/components/dialog";
import { SearchIcon, XIcon } from "@pa/ui/icons";
import Link from "next/link";
import { useEffect, useState } from "react";

import { CATALOGUE } from "../experiments/catalogue";
import { percentDone, stepPlace } from "./lab-steps";
import { currentRunId, listRuns } from "./use-attempt";

const name = (id: string) => t(`lab.switch.name.${id}` as MessageKey);
const topicName = (topic: Topic) => t(`catalogue.topic.${topic}` as MessageKey);

/** How far the student is: the run the lab would open, on this device only. */
type Place = { step: Step; done: number } | undefined;
async function placeOf(id: string): Promise<Place> {
  const runs = await listRuns(id);
  const run = runs.find((r) => r.attempt.id === currentRunId(id)) ?? runs.at(-1);
  if (!run || run.events.length === 0) return undefined;
  const s = replay(coachProjection, run.attempt, run.events);
  return { step: s.step, done: percentDone(s.completed, s.mode) };
}

export function ExperimentShelf({
  current,
  open,
  onOpenChange,
}: {
  current: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [find, setFind] = useState("");
  const [topic, setTopic] = useState<Topic>();
  const [places, setPlaces] = useState<Record<string, Place>>({});
  useEffect(() => {
    if (!open) return;
    let live = true;
    for (const { id } of CATALOGUE)
      void placeOf(id).then((p) => live && setPlaces((all) => ({ ...all, [id]: p })));
    return () => {
      live = false;
    };
  }, [open]);

  const topics = [...new Set(CATALOGUE.map((e) => e.topic))];
  const words = find.trim().toLowerCase();
  const shown = CATALOGUE.filter(
    (e) =>
      (!topic || e.topic === topic) &&
      `${name(e.id)} ${e.aim} ${topicName(e.topic)}`.toLowerCase().includes(words),
  );
  const how = (id: string) => {
    const p = places[id];
    if (!p) return t("lab.shelf.new");
    if (p.done === 100) return t("lab.shelf.done");
    return t("lab.shelf.at", {
      ...stepPlace(p.step),
      step: t(`lab.steps.${p.step}` as MessageKey),
    });
  };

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
        data-experiment-shelf
        className="top-0 flex max-h-dvh translate-y-0 flex-col gap-0 overflow-hidden p-0 text-sm duration-300 sm:max-w-none data-open:zoom-in-100 data-open:slide-in-from-top-8 data-closed:slide-out-to-top-8 motion-reduce:animate-none max-w-none"
      >
        <header className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-border px-4 py-3.5 md:px-7">
          <DialogTitle className="font-display text-2xl font-bold">
            {t("lab.shelf.title")}
          </DialogTitle>
          <label className="flex h-11 min-w-52 flex-1 items-center gap-2 border border-input px-3 has-focus-visible:outline-2 has-focus-visible:outline-ring sm:max-w-80">
            <SearchIcon className="size-4 text-muted-foreground" aria-hidden />
            <input
              type="search"
              aria-label={t("lab.shelf.search")}
              placeholder={t("lab.shelf.search")}
              value={find}
              onChange={(e) => setFind(e.target.value)}
              className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </label>
          <div role="group" aria-label={t("lab.shelf.topics")} className="flex flex-wrap gap-1.5">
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
                {x ? topicName(x) : t("lab.shelf.all")}
              </button>
            ))}
          </div>
          <span className="hidden flex-1 lg:block" />
          <DialogClose
            aria-label={t("lab.shelf.close")}
            className="ml-auto flex size-11 items-center justify-center text-soft hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring max-md:absolute max-md:top-2.5 max-md:right-2"
          >
            <XIcon className="size-5" aria-hidden />
          </DialogClose>
        </header>
        <div className="overflow-y-auto">
          <ul
            aria-label={t("lab.shelf.title")}
            className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,360px),1fr))] overflow-hidden p-0"
          >
            {shown.map((e) => (
              <li key={e.id} className="shadow-[0_0_0_1px_var(--border)]">
                {/* The whole page loads: a lab opens the attempt it was left at. */}
                <Link
                  href={`/lab/${e.id}`}
                  aria-current={e.id === current ? "page" : undefined}
                  onClick={() => onOpenChange(false)}
                  className="group flex h-full flex-col gap-1 p-5 hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring aria-[current=page]:bg-raised"
                >
                  <span
                    aria-hidden
                    className="flex h-40 items-center justify-center overflow-hidden"
                  >
                    <svg
                      viewBox={e.card.figure.viewBox}
                      className="h-full max-w-full overflow-visible transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
                    >
                      {e.card.figure.draw()}
                    </svg>
                  </span>
                  <span className="mt-2 flex items-baseline gap-2 text-base font-semibold">
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0"
                      style={{ background: `var(--pa-topic-${e.topic})` }}
                    />
                    {name(e.id)}
                  </span>
                  <span className="text-soft">{e.aim}</span>
                  <span className="mt-auto pt-2 font-mono text-xs text-muted-foreground">
                    {how(e.id)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p role="status" className={cn("m-0 px-7", shown.length === 0 && "py-12 text-base")}>
            {shown.length === 0 && t("lab.shelf.none", { find: find.trim() })}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-4 py-4 md:px-7">
            <p className="m-0 text-soft">
              <b className="text-foreground">{t("lab.shelf.examTitle")}</b> {t("lab.shelf.exam")}
            </p>
            <Link
              prefetch={false}
              href={`/lab/${current}/exam`}
              className="flex h-11 items-center bg-primary px-4 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {t("lab.exam.open")}
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
