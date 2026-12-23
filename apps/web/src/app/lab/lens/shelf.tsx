"use client";

import { LensPartView, type LensPart } from "@pa/apparatus/converging-lens-figure";
import { LENS_SHELF_ART } from "@pa/apparatus/converging-lens-shelf-art";
import { t } from "@pa/i18n";

import { ShelfView } from "../shelf-view";
import {
  isNeeded,
  LENS_SHELF,
  notNeededWhy,
  shelfName,
  type LensMethod,
  type LensShelfItem,
} from "./shelf-state";

const P = "experiments.lens";

/**
 * A lens experiment's shelf: among what it needs stand a diverging lens, a plane mirror, a prism and
 * the other method's parts.
 */
export function LensShelf({
  method,
  picked,
  wrong,
  lit,
  onPick,
}: {
  method: LensMethod;
  picked: ReadonlySet<LensPart>;
  wrong: LensShelfItem | undefined;
  lit: LensPart | undefined;
  onPick: (item: LensShelfItem) => void;
}) {
  return (
    <ShelfView
      fig={t(`${P}.shelf.fig`)}
      title={t(`${P}.shelf.title`)}
      text={t(`${P}.shelf.text.${method}`)}
      items={LENS_SHELF[method]}
      picked={(item) => isNeeded(method, item) && picked.has(item)}
      wrong={wrong}
      why={wrong && notNeededWhy(method, wrong)}
      lit={lit}
      name={shelfName}
      art={LENS_SHELF_ART}
      picture={(item, className) => <LensPartView part={item as LensPart} className={className} />}
      onPick={onPick}
      columns="grid-cols-2 sm:grid-cols-4"
      nameClass="text-center"
    />
  );
}
