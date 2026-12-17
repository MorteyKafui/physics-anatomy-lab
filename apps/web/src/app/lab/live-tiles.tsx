"use client";
// Live number tiles and What changed (design/mockups/LiveTiles.dc.html, approved 17 December
// 2026), the same in every practical: the student's own last reading above the bench, and in the
// coach what changed from the reading before. Never the model's answer: a setting changed but not
// yet measured shows only the setting, and "measure it" beside the rest.
import { liveShown, type LiveReadings, type LiveTile } from "@pa/experiments/live-tiles";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/live";
import { cn } from "@pa/ui";
import { useEffect, useRef } from "react";

const msg = (key: string, params?: Readonly<Record<string, string | number>>) =>
  t(key as MessageKey, params as Record<string, string | number> | undefined);
const withUnit = (tile: LiveTile) => `${liveShown(tile)} ${tile.unit}`;
const label = (experiment: string, id: string) => msg(`lab.live.tile.${experiment}.${id}`);

/** The setting on the bench now, in the first tile's unit, when it differs from the last reading. */
function pendingSetting(live: LiveReadings, setting: number | undefined) {
  const first = live.tiles[0];
  if (setting === undefined || !first) return undefined;
  const now = { ...first, value: setting };
  return liveShown(now) === liveShown(first) ? undefined : now;
}

export function LiveTileRow({
  experiment,
  live,
  setting,
}: {
  experiment: string;
  live: LiveReadings;
  /** The quantity the student sets, as it is on the bench now (the first tile's unit). */
  setting?: number;
}) {
  const pending = pendingSetting(live, setting);
  return (
    <section
      aria-label={t("lab.live.label")}
      aria-live="polite"
      className="grid grid-cols-2 gap-2 border-b border-border px-5 py-3 sm:grid-cols-[repeat(auto-fit,minmax(140px,1fr))] md:px-6"
    >
      {live.tiles.map((tile, i) => {
        const before = live.previous?.[i];
        const shownTile = i === 0 && pending ? pending : tile;
        const moved = before && liveShown(before) !== liveShown(tile);
        let note = t("lab.live.reading", { n: live.count });
        let tone: "set" | "new" | undefined;
        if (pending) {
          note = i === 0 ? t("lab.live.set") : t("lab.live.measureIt");
          tone = i === 0 ? "set" : undefined;
        } else if (moved) {
          note = t("lab.live.was", { value: withUnit(before) });
          tone = "new";
        }
        return (
          <div
            key={tile.id}
            className={cn(
              "flex flex-col gap-0.5 border border-border bg-surface px-3 py-2",
              tone === "set" && "border-warn",
              tone === "new" && "border-ok",
            )}
          >
            <span className="text-xs text-muted-foreground">{label(experiment, tile.id)}</span>
            <span className="font-mono text-lg">
              {pending && i > 0 ? "–" : withUnit(shownTile)}
            </span>
            <span
              className={cn(
                "text-xs text-muted-foreground",
                tone === "set" && "text-warn",
                tone === "new" && "text-ok",
              )}
            >
              {note}
            </span>
          </div>
        );
      })}
      <div className="flex flex-col gap-0.5 border border-border bg-surface px-3 py-2">
        <span className="text-xs text-muted-foreground">{t("lab.live.readings")}</span>
        <span className="font-mono text-lg">
          {live.target
            ? t("lab.live.of", { n: live.settings, target: live.target })
            : live.settings}
        </span>
      </div>
    </section>
  );
}

/** What changed, in the coach: the change between the last two readings, and its sentence. */
export function WhatChanged({
  experiment,
  live,
  setting,
  say,
}: {
  experiment: string;
  live: LiveReadings;
  setting?: number;
  /** Speaks a line when sound is on; the sentence is said once for each new reading. */
  say?: (line: string) => void;
}) {
  const pending = pendingSetting(live, setting);
  const said = useRef(live.count);
  useEffect(() => {
    if (live.count <= said.current) return;
    said.current = live.count;
    if (say && live.note) say(msg(live.note.key, live.note.params));
  }, [live, say]);
  const first = live.tiles[0];
  return (
    <section
      aria-labelledby="what-changed"
      aria-live="polite"
      className="flex flex-col gap-2 border border-border bg-background p-3.5"
    >
      <h3 id="what-changed" className="font-semibold">
        {t("lab.live.changed")}
      </h3>
      {pending && first ? (
        <>
          <Row name={label(experiment, first.id)} from={first} to={pending} />
          <p className="text-sm text-muted-foreground">
            {t("lab.live.setNote", { name: label(experiment, first.id) })}
          </p>
        </>
      ) : live.note ? (
        <>
          {live.changed.map((c) => (
            <Row key={c.id} name={label(experiment, c.id)} from={c.from} to={c.to} />
          ))}
          <p className="border-t border-border pt-2 text-sm text-ok">
            {msg(live.note.key, live.note.params)}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t("lab.live.first")}</p>
      )}
    </section>
  );
}

function Row({ name, from, to }: { name: string; from: LiveTile; to: LiveTile }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{name}</span>
      <span className="font-mono">
        {liveShown(from)} → {withUnit(to)}
      </span>
    </div>
  );
}
