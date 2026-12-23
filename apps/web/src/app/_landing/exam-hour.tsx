"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import "@pa/apparatus/exam-desk.css";
import Link from "next/link";
import { lazy, Suspense, useEffect, useRef, useState } from "react";

import { stillPage } from "./use-lite";

// The drawing is fetched only as the section comes near, as every figure on this page is.
const ExamDesk = lazy(() =>
  import("@pa/apparatus/exam-desk").then((m) => ({ default: m.ExamDesk })),
);

export interface HourPart {
  readonly id: string;
  readonly minutes: number;
  /** The lab's own name for it, and what the candidate does. */
  readonly name: string;
  readonly about: string;
}

const HOUR = 60;
/** When the marked script is complete (EXAM_DESK_END, without loading the drawing for it). */
const END = 61.2;
/** Minutes of the exam in one second of the page, during the hour and after the bell. */
const PACE = 2.1;
const AFTER = 0.32;
/** Drawn 30 times a second: enough for a pencil, and a low-cost phone keeps up. */
const FRAME_MS = 1000 / 30 - 2;

/**
 * Exam mode's hour (design/mockups/redesign/home.html, ADR 0062): a desk whose clock runs the hour
 * in half a minute while the script fills in, beside the eight parts it is made of. The parts and
 * their minutes are the lab's own (EXAM_PARTS). Press a part, or drag the hour, to see any moment.
 * It runs once when it is seen; in Lite mode or with reduced motion it shows the finished script.
 */
export function ExamHour({ parts }: { parts: readonly HourPart[] }) {
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((n, p) => n + p.minutes, 0));
  const [minute, setMinute] = useState(0);
  const [running, setRunning] = useState(false);
  const [near, setNear] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const now = useRef(0);
  const part = starts.reduce((k, s, i) => (minute >= s ? i : k), 0);
  const over = minute >= HOUR;
  const go = (m: number) => {
    now.current = m;
    setMinute(m);
  };

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (at: number) => {
      raf = requestAnimationFrame(tick);
      if (at - last < FRAME_MS) return;
      const dt = Math.min(0.1, Math.max(0, (at - last) / 1000));
      last = at;
      const m = Math.min(END, now.current + dt * (now.current < HOUR ? PACE : AFTER));
      now.current = m;
      setMinute(m);
      if (m >= END) setRunning(false);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const still = stillPage();
    const coming = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        if (still) {
          now.current = END;
          setMinute(END);
        }
        coming.disconnect();
      },
      { rootMargin: "100% 0px" },
    );
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        // Unless the visitor has already chosen a moment.
        if (now.current === 0) setRunning(true);
        seen.disconnect();
      },
      { threshold: 0.45 },
    );
    coming.observe(el);
    if (!still) seen.observe(el);
    return () => {
      coming.disconnect();
      seen.disconnect();
    };
  }, []);

  const jump = (m: number) => {
    setRunning(false);
    go(m);
  };
  return (
    <div className="pa-hour">
      <div className="card">
        <div ref={box} className="desk">
          {near && (
            <Suspense fallback={null}>
              <ExamDesk
                minute={minute}
                part={part}
                running={running}
                label={t("landing.exam.figure")}
              />
            </Suspense>
          )}
        </div>
        <div className="bar">
          <button
            type="button"
            className="play"
            onClick={() => {
              if (minute >= END) go(0);
              setRunning((on) => !on);
            }}
          >
            {t(
              running
                ? "landing.exam.pause"
                : minute >= END
                  ? "landing.exam.again"
                  : "landing.exam.start",
            )}
          </button>
          <input
            type="range"
            min={0}
            max={HOUR}
            step={0.25}
            value={Math.min(HOUR, minute)}
            aria-label={t("landing.exam.minutes")}
            aria-valuetext={t("landing.exam.valueText", {
              minute: Math.floor(Math.min(HOUR, minute)),
              part: parts[part]!.name,
            })}
            onChange={(e) => jump(Number(e.target.value))}
          />
          <output>
            {over
              ? t("landing.exam.over")
              : t("landing.exam.left", { n: Math.ceil(HOUR - minute) })}
          </output>
        </div>
      </div>
      <div className="side">
        <ol>
          {parts.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={!over && i === part}
                data-done={over || i < part}
                // To the middle of the part, where something is being written.
                onClick={() => jump(starts[i]! + (i === 0 ? 0 : p.minutes * 0.55))}
              >
                <b>{p.name}</b>
                <em>{t("exam.minutes", { n: p.minutes })}</em>
                <span>{p.about}</span>
              </button>
            </li>
          ))}
        </ol>
        <Link prefetch={false} href="/exam" className="pa-rise go">
          {t("landing.exam.choose")}
        </Link>
      </div>
    </div>
  );
}
