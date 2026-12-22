"use client";

import { lessonDeviceKey } from "@pa/experiments/lesson";
import { CheckIcon } from "@pa/ui/icons";
import Link from "next/link";
import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * The "You'll learn" list on an experiment's page (LessonDetails board), with the goals the
 * student's last attempt ticked in this browser. Nothing is sent (ADR 0050): the lab keeps the
 * ticks here and this reads them. The page gives the words, so they are not downloaded twice.
 */
export function LessonGoals({
  experimentId,
  goals,
  words,
  labHref,
}: {
  experimentId: string;
  goals: readonly { step: string; name: string; text: string }[];
  /** `device` keeps its {n}, filled in here. */
  words: { how: string; device: string; carryOn: string; done: string };
  labHref: string;
}) {
  const saved = useSyncExternalStore(
    never,
    () => {
      try {
        return window.localStorage.getItem(lessonDeviceKey(experimentId)) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const on = goals.filter((g) => stepsIn(saved).includes(g.step));
  return (
    <>
      <ul className="m-0 grid list-none gap-x-6 gap-y-2.5 p-0 min-[900px]:grid-cols-2">
        {goals.map((g) => {
          const done = on.includes(g);
          return (
            <li key={g.step} data-goal={g.step} data-done={done} className="flex gap-3">
              <span
                aria-hidden
                className={`mt-0.5 flex size-5 flex-none items-center justify-center border-[1.5px] ${
                  done
                    ? "border-[var(--pa-on-paper)] bg-[var(--pa-on-paper)] text-white"
                    : "border-[var(--pa-on-paper-muted)]"
                }`}
              >
                {done && <CheckIcon className="size-3.5" strokeWidth={3} />}
              </span>
              <span>
                <span className="block font-mono text-xs text-[var(--pa-on-paper-muted)]">
                  {g.name}
                </span>
                {g.text}
                {done && <span className="sr-only"> ({words.done})</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="m-0 border-t border-[var(--pa-paper-line)] pt-2.5 text-sm text-[var(--pa-on-paper-muted)]">
        {on.length ? (
          <>
            {words.device.replace("{n}", String(on.length))}{" "}
            <Link
              prefetch={false}
              href={labHref}
              className="text-[var(--pa-on-paper)] underline focus-visible:outline-2"
            >
              {words.carryOn}
            </Link>
          </>
        ) : (
          words.how
        )}
      </p>
    </>
  );
}

function stepsIn(saved: string): readonly unknown[] {
  try {
    const v: unknown = JSON.parse(saved || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
