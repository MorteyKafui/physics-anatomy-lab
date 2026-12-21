"use client";
// Ohm's law's Watch both (watch.tsx): the lab's own circuit, the key left closed beside the key
// opened after the reading. Numbers from the run's finding (the cells' drop, worked out by the
// polarisation model in packages/physics).
import { OhmsLawFigure } from "@pa/apparatus/ohms-law-figure";
import { CORRECT_LEADS } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";

import type { WatchFor } from "./watch";

const msg = (key: string, params?: Record<string, string | number>) => t(key as MessageKey, params);

export const watchOhmsLaw: WatchFor = (m) => {
  const P = "experiments.ohms-law.watch";
  const draw = (keyClosed: boolean) => (
    <OhmsLawFigure
      leads={CORRECT_LEADS}
      keyClosed={keyClosed}
      jockey={{ at: 0.6, pressed: keyClosed }}
      className="w-full"
      label={msg("review.any.watchFigure")}
    />
  );
  if (m.rule !== "ohms-law-key-left-closed") return undefined;
  return {
    yours: {
      figure: draw(true),
      caption: msg(`${P}.key.yours`, {
        seconds: m.params.seconds ?? 0,
        millivolts: m.params.millivolts ?? 0,
      }),
    },
    right: { figure: draw(false), caption: msg(`${P}.key.right`) },
  };
};
