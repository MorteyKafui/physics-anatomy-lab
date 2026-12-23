"use client";

import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import { useEffect, useState, useSyncExternalStore } from "react";

import { SIMULATIONS } from "../_landing/simulations";
import { keptSimulations } from "./kept";
import { NEEDS } from "./kept-names";

const onHash = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};

/**
 * Why a visitor with no connection was sent here from a simulation that is not on the device
 * (ADR 0066). Everyone else sees nothing.
 */
export function NotOnDevice() {
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  const hash = useSyncExternalStore(
    onHash,
    () => window.location.hash,
    () => "",
  );
  useEffect(() => {
    void keptSimulations().then(setKept);
  }, []);
  const needed = SIMULATIONS.find((s) => hash === `${NEEDS}${s.id}` && !kept.has(s.id));
  return (
    // Out of the layout while it is empty, but there for a screen reader to hear it filled.
    <p role="status" className="m-0 text-[15px] text-[var(--pa-on-paper-muted)] empty:absolute">
      {needed && t("page.needs", { name: t(`sim.name.${needed.id}` as MessageKey) })}
    </p>
  );
}
