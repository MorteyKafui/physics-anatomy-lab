"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";

import "./bento.css";
import type { BentoData } from "./cards-data";
import { stillPage } from "./use-lite";

const pictures = () => import("./bento-pictures");
const ResultsPicture = lazy(() => pictures().then((m) => ({ default: m.ResultsPicture })));
const VoicePicture = lazy(() => pictures().then((m) => ({ default: m.VoicePicture })));
const SnapsPicture = lazy(() => pictures().then((m) => ({ default: m.SnapsPicture })));

/** Holds a picture's place, at its proportions, until it comes within a screen of view. */
function Near({ ratio, children }: { ratio: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          seen.disconnect();
        }
      },
      { rootMargin: "100% 0px" },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const hold = <div style={{ aspectRatio: ratio }} />;
  return <div ref={box}>{near ? <Suspense fallback={hold}>{children}</Suspense> : hold}</div>;
}

// The features grid, planned as stageshow's bento rules ask (references/bento.md), before any
// tile was built:
//
//   Tile          Span   Kind        The one thing                          Moves (once, in view)
//   Results       2 × 1  Component   the T² against l sheet, from the model  points land, the line draws, g rolls
//   Offline       1 × 1  Statement   the real connection, in a status chip  changes when the connection does
//   Voice         1 × 1  Component   one coach line and its level meter     the meter fills as the line is said
//   Snapshots     1 × 1  Object      a stack of exported figures            the newest drops onto the stack
//   Exam          1 × 1  Stat        the paper's countdown                  ticks while on screen
//
// No window chrome anywhere (the coach demo above has the one window). Each picture is its own
// Stage; the copy is page text. Every number is the physics' (the graph) or the lab's own
// settings (the exam's time).

function Copy({ title, about }: { title: string; about: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="m-0 text-2xl font-semibold">{title}</h3>
      <p className="m-0 text-[var(--pa-text-soft)]">{about}</p>
    </div>
  );
}

const tile =
  "flex min-w-0 flex-col gap-5 overflow-hidden border border-[var(--pa-line)] bg-[var(--pa-ink-850)] p-7";

/**
 * "Everything you need for the practical, in one tab" (Main.dc.html, the features grid), as
 * stageshow product shots of the lab's own pieces.
 */
export function Bento({ data }: { data: BentoData }) {
  const [colour, setColour] = useState(true);
  const { slope, g } = data.graph;
  const segment = (on: boolean) =>
    `px-3 py-1.5 text-sm font-medium ${on ? "bg-[var(--pa-text)] text-[var(--pa-ink-950)]" : "bg-transparent text-[var(--pa-text-soft)]"} focus-visible:outline-2 focus-visible:outline-offset-[2px] focus-visible:outline-[var(--pa-accent)]`;

  return (
    <div className="grid grid-cols-1 gap-4 min-[901px]:grid-cols-3">
      <section id="research" className={`${tile} min-[901px]:col-span-2 pb-0`}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="max-w-[30em]">
            <Copy title={t("landing.bento.results")} about={t("landing.bento.results.about")} />
          </div>
          <div className="flex flex-col items-start gap-2">
            <div
              role="group"
              aria-label={t("landing.bento.colours")}
              className="inline-flex border border-[var(--pa-line-strong)]"
            >
              <button
                type="button"
                aria-pressed={colour}
                onClick={() => setColour(true)}
                className={segment(colour)}
              >
                {t("landing.bento.colour")}
              </button>
              <button
                type="button"
                aria-pressed={!colour}
                onClick={() => setColour(false)}
                className={segment(!colour)}
              >
                {t("landing.bento.mono")}
              </button>
            </div>
            <span className="font-mono text-xs text-[var(--pa-text-muted)]">
              PNG · SVG · PDF · CSV · XLSX
            </span>
          </div>
        </div>
        <div
          role="img"
          aria-label={t("landing.bento.results.graph", {
            colour: t(colour ? "landing.bento.colour" : "landing.bento.mono"),
            slope: slope.toFixed(2),
            g: g.toFixed(2),
          })}
          className="-mx-7 mt-auto"
        >
          <Near ratio="760 / 250">
            <ResultsPicture data={data} colour={colour} />
          </Near>
        </div>
      </section>

      <section className={tile}>
        <Copy title={t("landing.bento.offline")} about={t("landing.bento.offline.about")} />
        <Connection />
      </section>

      <section className={`${tile} pb-0`}>
        <Copy title={t("landing.bento.voice")} about={t("landing.bento.voice.about")} />
        <div className="-mx-7 mt-auto" aria-hidden="true">
          <Near ratio="380 / 170">
            <VoicePicture />
          </Near>
        </div>
      </section>

      <section className={`${tile} pb-0`}>
        <Copy title={t("landing.bento.snapshots")} about={t("landing.bento.snapshots.about")} />
        <div className="-mx-7 mt-auto" aria-hidden="true">
          <Near ratio="380 / 170">
            <SnapsPicture />
          </Near>
        </div>
      </section>

      <section className={tile}>
        <Copy title={t("landing.bento.exam")} about={t("landing.bento.exam.about")} />
        <Countdown minutes={data.examMinutes} />
      </section>
    </div>
  );
}

/** The real connection, in the lab's own status words. */
function Connection() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return (
    <p role="status" data-online={online} className="m-0 mt-auto flex flex-col gap-2">
      <span className="flex items-center gap-3 font-display text-[56px] font-extrabold leading-none tracking-[-0.03em]">
        <span
          aria-hidden="true"
          className="size-3 shrink-0"
          style={{ background: online ? "var(--pa-topic-measurement)" : "var(--pa-warn)" }}
        />
        {t(online ? "landing.bento.online.short" : "landing.bento.offline.short")}
      </span>
      <span className="text-[13px] text-[var(--pa-text-muted)]">
        {t(online ? "landing.bento.online" : "landing.bento.offlineNow")}
      </span>
    </p>
  );
}

/** The paper's own time, counting down while the tile is on screen (never in Lite mode). */
function Countdown({ minutes }: { minutes: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(minutes * 60);
  useEffect(() => {
    const el = box.current;
    if (!el || stillPage()) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const seen = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry?.isIntersecting)
        timer = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : minutes * 60)), 1000);
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      clearInterval(timer);
    };
  }, [minutes]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div ref={box} className="mt-auto flex flex-col gap-2">
      <span className="font-mono text-[64px] leading-none tabular-nums" aria-hidden="true">
        {mm}:{ss}
      </span>
      <span className="text-[13px] text-[var(--pa-text-muted)]">
        {t("landing.bento.exam.time", { minutes })}
      </span>
    </div>
  );
}
