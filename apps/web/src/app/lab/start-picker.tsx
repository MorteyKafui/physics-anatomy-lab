"use client";

import { t, type MessageKey } from "@pa/i18n";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import Link from "next/link";
import { useState } from "react";

/**
 * After the tour (Tour board): "Where should we start?" Two quick choices, and a practical
 * suggested from them. Kept on this device only. The board's teacher choices are left out while
 * accounts are switched off (ADR 0047): there are no classes to run.
 */
const LEVELS = ["shs", "university", "exploring"] as const;
const GOALS = ["wassce", "learn", "new"] as const;
type Level = (typeof LEVELS)[number];
type Goal = (typeof GOALS)[number];

/** The practical to start with: the lab manual's for a university student, else the pendulum. */
export const suggestFor = (level: Level, goal: Goal) =>
  level === "university" && goal !== "wassce" ? "ohms-law" : "simple-pendulum";

export function StartPicker({ onClose }: { onClose: () => void }) {
  const [level, setLevel] = useState<Level>("shs");
  const [goal, setGoal] = useState<Goal>("wassce");
  const id = suggestFor(level, goal);
  const group = <T extends string>(
    name: "level" | "goal",
    options: readonly T[],
    value: T,
    set: (v: T) => void,
  ) => (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{t(`lab.tour.pick.${name}` as MessageKey)}</span>
      <div
        role="radiogroup"
        aria-label={t(`lab.tour.pick.${name}` as MessageKey)}
        className="flex flex-wrap gap-1.5"
      >
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => set(o)}
            className={cn(
              "border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring",
              value === o
                ? "border-[var(--pa-on-paper)] bg-[var(--pa-on-paper)] text-[var(--pa-paper)]"
                : "border-[var(--pa-paper-line)]",
            )}
          >
            {t(`lab.tour.pick.${name}.${o}` as MessageKey)}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <div
      role="dialog"
      aria-label={t("lab.tour.pick.title")}
      className="fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md flex-col gap-4 bg-[var(--pa-paper)] p-5 text-[var(--pa-on-paper)] shadow-2xl"
    >
      <div>
        <h2 className="font-display text-xl font-bold">{t("lab.tour.pick.title")}</h2>
        <p className="text-sm text-[var(--pa-on-paper-muted)]">{t("lab.tour.pick.text")}</p>
      </div>
      {group("level", LEVELS, level, setLevel)}
      {group("goal", GOALS, goal, setGoal)}
      <p className="border-l-4 border-[var(--pa-accent-fill)] pl-3 text-sm">
        <b>{t("lab.tour.pick.suggest", { name: t(`experiments.${id}.title`) })}</b>{" "}
        {t(`lab.tour.pick.why.${id}`)}
      </p>
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/lab/${id}`}
          onClick={onClose}
          className="flex h-9 items-center bg-primary px-3 text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring"
        >
          {t("lab.tour.pick.start")}
        </Link>
        <Button variant="ghost" onClick={onClose}>
          {t("lab.tour.pick.close")}
        </Button>
      </div>
      <p className="text-xs text-[var(--pa-on-paper-muted)]">{t("lab.tour.pick.replay")}</p>
    </div>
  );
}
