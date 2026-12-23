"use client";
// The experiment shelf (LabRoom board): every experiment in one list with its picture, found by
// its name or topic, with how far the student is in each on this device. It loads, with its
// pictures, the first time it is opened. It lists the catalogue, so a new experiment is on it.
import { coachProjection, replay, type Step } from "@pa/engine";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/lab-room";
import type { Topic } from "@pa/ui";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ShelfDialog } from "../_shelf/shelf-dialog";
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
    <ShelfDialog
      kind="experiment"
      current={current}
      open={open}
      onOpenChange={onOpenChange}
      items={CATALOGUE.map((e) => ({
        id: e.id,
        name: name(e.id),
        aim: e.aim,
        topic: e.topic,
        // The lab there opens the attempt it was left at.
        href: `/lab/${e.id}`,
        picture: <svg viewBox={e.card.figure.viewBox}>{e.card.figure.draw()}</svg>,
        foot: how(e.id),
      }))}
      words={{
        title: t("lab.shelf.title"),
        close: t("lab.shelf.close"),
        search: t("lab.shelf.search"),
        topics: t("lab.shelf.topics"),
        all: t("lab.shelf.all"),
        topic: topicName,
        none: (find) => t("lab.shelf.none", { find }),
      }}
      footer={
        <>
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
        </>
      }
    />
  );
}
