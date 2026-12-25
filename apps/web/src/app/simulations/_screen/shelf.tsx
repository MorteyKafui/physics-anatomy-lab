"use client";
// The simulations' shelf (sims.html): every simulation that is built, with its picture, found by
// its name or topic, as the experiments' shelf is. It lists _landing/simulations.ts, so a new
// simulation is on it without a change here. It loads the first time it is opened.
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import { ApparatusAtWork } from "@pa/ui";

import { SIMULATIONS, simulationHref } from "../../_landing/simulations";
import { ShelfDialog } from "../../_shelf/shelf-dialog";
import { inOrder } from "../../_topics/order";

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
      items={inOrder(
        SIMULATIONS.filter((s) => s.live),
        (s) => t(`sim.name.${s.id}` as MessageKey),
      ).map((s) => ({
        id: s.id,
        name: t(`sim.name.${s.id}` as MessageKey),
        aim: t(`page.card.${s.id}.text` as MessageKey),
        find: t(`page.card.${s.id}.find` as MessageKey),
        topic: s.topic,
        href: simulationHref(s.id),
        picture: <ApparatusAtWork of={s.id} height={160} />,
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
