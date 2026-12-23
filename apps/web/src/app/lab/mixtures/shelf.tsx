"use client";

import { MixturesPartView, type MixturesPart } from "@pa/apparatus/mixtures-figure";
import { MIXTURES_SHELF_ART } from "@pa/apparatus/mixtures-shelf-art";
import { t } from "@pa/i18n";
// The shelf's own words load with it (the lab's JavaScript budget).
import "@pa/i18n/mixtures-shelf";

import { ShelfView } from "../shelf-view";
import {
  isNeeded,
  MIXTURES_SHELF,
  notNeededWhy,
  shelfName,
  type MixturesMethod,
  type MixturesShelfItem,
} from "./shelf-state";

const P = "experiments.mixtures";

/**
 * A method of mixtures experiment's shelf: among what it needs stand a polystyrene cup, a test
 * tube, a spring balance and the other method's parts.
 */
export function MixturesShelf({
  method,
  picked,
  wrong,
  lit,
  onPick,
}: {
  method: MixturesMethod;
  picked: ReadonlySet<MixturesPart>;
  wrong: MixturesShelfItem | undefined;
  lit: MixturesPart | undefined;
  onPick: (item: MixturesShelfItem) => void;
}) {
  return (
    <ShelfView
      fig={t(`${P}.shelf.fig`)}
      title={t(`${P}.shelf.title`)}
      text={t(`${P}.shelf.text.${method}`)}
      items={MIXTURES_SHELF[method]}
      picked={(item) => isNeeded(method, item) && picked.has(item)}
      wrong={wrong}
      why={wrong && notNeededWhy(method, wrong)}
      lit={lit}
      name={shelfName}
      art={MIXTURES_SHELF_ART}
      picture={(item, className) => (
        <MixturesPartView part={item as MixturesPart} className={className} />
      )}
      onPick={onPick}
      columns="grid-cols-3 sm:grid-cols-4 lg:grid-cols-6"
      nameClass="text-center"
    />
  );
}
