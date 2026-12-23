"use client";

import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import type { Topic } from "@pa/ui";
import { useEffect, useState, useSyncExternalStore } from "react";

import { SIMULATIONS } from "../_landing/simulations";
import { canKeep, keepSimulations, keptSimulations } from "./kept";
import { NEEDS } from "./kept-names";

const onHash = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};

/**
 * Keeps a topic's simulations on this device (ADR 0066). Any simulation is kept once it is opened;
 * this keeps the rest before a lesson with no connection. It also says why a visitor with no
 * connection was sent here from a simulation that is not on the device.
 */
export function KeepOffline({ topic }: { topic: Topic | "all" }) {
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const hash = useSyncExternalStore(
    onHash,
    () => window.location.hash,
    () => "",
  );
  useEffect(() => {
    void keptSimulations().then(setKept);
  }, []);

  const ids = SIMULATIONS.filter((s) => s.live && (topic === "all" || s.topic === topic)).map(
    (s) => s.id,
  );
  const done = ids.every((id) => kept.has(id));
  const needed = SIMULATIONS.find((s) => hash === `${NEEDS}${s.id}` && !kept.has(s.id));

  const keep = async () => {
    if (done || asking) return;
    setAsking(true);
    setFailed(false);
    const ok = (await canKeep()) && (await keepSimulations(ids));
    setKept(await keptSimulations());
    setFailed(!ok);
    setAsking(false);
  };
  const label = done
    ? "page.keep.done"
    : asking
      ? "page.keep.asking"
      : topic === "all"
        ? "page.keep.all"
        : "page.keep.topic";
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-[var(--pa-on-paper-muted)]">
      <button
        type="button"
        aria-disabled={done || asking}
        onClick={() => void keep()}
        className="border border-[var(--pa-paper-line)] bg-white px-3 py-2 text-sm font-medium text-[var(--pa-on-paper)] not-aria-disabled:cursor-pointer aria-disabled:text-[var(--pa-on-paper-muted)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]"
      >
        {t(label)}
      </button>
      <p role="status" className="m-0">
        {failed
          ? t("page.keep.failed")
          : needed
            ? t("page.keep.needs", { name: t(`page.card.${needed.id}.name` as MessageKey) })
            : t("page.keep.about")}
      </p>
    </div>
  );
}
