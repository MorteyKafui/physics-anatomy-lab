"use client";

import { OhmsLawPartView, type OhmsLawPart } from "@pa/apparatus/ohms-law-figure";
import { OHMS_LAW_SHELF_ART, type OhmsLawShelfDistractor } from "@pa/apparatus/ohms-law-shelf-art";
import { t, type MessageKey } from "@pa/i18n";

import { ShelfView } from "../shelf-view";
import { isNeeded, OHMS_SHELF, shelfName, type OhmsShelfItem } from "./shelf-state";

const P = "experiments.ohms-law";

/**
 * The Ohm's law shelf: among what the experiment needs stand a slide rheostat, a galvanometer and
 * a torch bulb.
 */
export function OhmsLawShelf({
  picked,
  wrong,
  lit,
  onPick,
}: {
  picked: ReadonlySet<OhmsLawPart>;
  wrong: OhmsLawShelfDistractor | undefined;
  lit: OhmsLawPart | undefined;
  onPick: (item: OhmsShelfItem) => void;
}) {
  return (
    <ShelfView<OhmsShelfItem>
      fig={t(`${P}.shelf.fig`)}
      title={t(`${P}.shelf.title`)}
      text={t(`${P}.shelf.text`)}
      items={OHMS_SHELF}
      picked={(item) => isNeeded(item) && picked.has(item)}
      wrong={wrong}
      why={wrong && t(`${P}.shelf.${wrong}.why` as MessageKey)}
      lit={lit}
      name={shelfName}
      art={OHMS_LAW_SHELF_ART}
      picture={(item, className) => (
        <OhmsLawPartView part={item as OhmsLawPart} className={className} />
      )}
      onPick={onPick}
      columns="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
    />
  );
}
