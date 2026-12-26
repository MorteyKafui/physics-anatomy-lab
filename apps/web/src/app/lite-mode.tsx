"use client";

import { useEffect, useSyncExternalStore } from "react";

import { liteOn, watchLite } from "./lite";

export const useLite = () => useSyncExternalStore(watchLite, liteOn, () => false);

/** Turns Lite mode on for the whole page: `data-lite` on <html>, which packages/ui styles read. */
export function LiteMode() {
  const lite = useLite();
  useEffect(() => {
    document.documentElement.toggleAttribute("data-lite", lite);
  }, [lite]);
  return null;
}
