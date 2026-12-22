"use client";
// The simulations' shelf (sims.html): every simulation that is built, with its picture, found by
// its name or topic, as the experiments' shelf is. It lists _landing/simulations.ts, so a new
// simulation is on it without a change here. It loads the first time it is opened.
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";

import { SIMULATIONS, simulationHref } from "../../_landing/simulations";
import { ShelfDialog } from "../../_shelf/shelf-dialog";

export function SimulationShelf({
  current,
  open,
  onOpenChange,
}: {
  current: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ShelfDialog
      kind="simulation"
      current={current}
      open={open}
      onOpenChange={onOpenChange}
      items={SIMULATIONS.filter((s) => s.live).map((s) => ({
        id: s.id,
        name: t(`page.card.${s.id}.name` as MessageKey),
        aim: t(`page.card.${s.id}.text` as MessageKey),
        topic: s.topic,
        href: simulationHref(s.id),
        // The page's own picture: a still of the figure, drawn from the model.
        picture: (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/simulations/${s.id}.svg`}
            alt=""
            width={400}
            height={300}
            decoding="async"
            className="w-auto bg-[var(--pa-paper)] object-contain"
          />
        ),
        foot: s.id === current ? t("sim.shelf.here") : "",
      }))}
      words={{
        title: t("sim.shelf.title"),
        close: t("sim.shelf.close"),
        search: t("sim.shelf.search"),
        topics: t("sim.shelf.topics"),
        all: t("page.all"),
        topic: (topic) => t(`page.topic.${topic}` as MessageKey),
        none: (find) => t("sim.shelf.none", { find }),
      }}
    />
  );
}
