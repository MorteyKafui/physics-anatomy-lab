"use client";

import { emphasis, t } from "@pa/i18n";
import "@pa/i18n/landing";
import { graphPalette, Logo } from "@pa/ui";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import "./bento.css";
import type { BentoData } from "./cards-data";
import { STAGE_LOOK } from "./stage-look";
import { Roll } from "./stageshow-kit/motion/Roll";
import { Bar } from "./stageshow-kit/window";
import { Stage } from "./stageshow-kit/stage";
import type { Act } from "./stageshow-kit/act";
import { stillPage } from "./use-lite";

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

/** The voice tile's meter: a drawing of a voice speaking, not data. */
const LEVELS = [
  0.4, 0.7, 0.5, 0.9, 0.6, 1, 0.8, 0.5, 0.7, 0.4, 0.6, 0.9, 1, 0.7, 0.5, 0.8, 0.6, 0.4, 0.7, 0.9,
  0.5, 0.6, 0.8, 0.4, 0.7, 0.5, 0.3, 0.6,
];
/** How far through the line the voice has got when the beat settles. */
const SAID = 16;
/** The tiles' beats, staggered in reading order (stageshow: 80 to 120 ms apart). */
const LEAD = 450;
const STEP = 110;

type Beat = { on: boolean };
const BEFORE: Beat = { on: false };
const AFTER: Beat = { on: true };
const beat = (i: number) => async (a: Act<Beat>) => {
  await a.wait(LEAD + i * STEP);
  a.set({ on: true });
  await a.wait(4000);
};
const BEATS = [beat(0), beat(1), beat(2)];

const noChange = () => () => {};
/** Whether the page may move: not in Lite mode, not with reduced motion (the stages show their still). */
const useMoving = () =>
  useSyncExternalStore(
    noChange,
    () => !stillPage(),
    () => false,
  );

function Picture({
  i,
  width,
  height,
  compact,
  className,
  children,
}: {
  i: number;
  width: number;
  height: number;
  compact?: { below: number; width: number; height: number };
  className: string;
  children: (s: Beat) => ReactNode;
}) {
  const moving = useMoving();
  return (
    <Stage<Beat>
      width={width}
      height={height}
      compact={compact}
      initial={BEFORE}
      poster={AFTER}
      script={moving ? BEATS[i] : undefined}
      play="once"
      theme="dark"
      tokens={STAGE_LOOK}
      className={`pa-bento-pic ${className}`}
    >
      {(s) => children(s)}
    </Stage>
  );
}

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
          <Picture
            i={0}
            width={760}
            height={250}
            compact={{ below: 520, width: 358, height: 230 }}
            className="pa-bento-results"
          >
            {(s) => <GraphSheet data={data} colour={colour} on={s.on} />}
          </Picture>
        </div>
      </section>

      <section className={tile}>
        <Copy title={t("landing.bento.offline")} about={t("landing.bento.offline.about")} />
        <Connection />
      </section>

      <section className={`${tile} pb-0`}>
        <Copy title={t("landing.bento.voice")} about={t("landing.bento.voice.about")} />
        <div className="-mx-7 mt-auto" aria-hidden="true">
          <Picture i={1} width={380} height={170} className="pa-bento-voice">
            {(s) => (
              <div className="pa-voice" data-on={s.on || undefined}>
                <div className="pa-voice-meter">
                  {LEVELS.map((v, i) => (
                    <span
                      key={i}
                      data-said={i < SAID || undefined}
                      style={{
                        height: Math.round(v * 44),
                        transitionDelay: `${i < SAID ? i * 70 : 0}ms`,
                      }}
                    />
                  ))}
                </div>
                <p className="pa-voice-line">
                  “
                  {emphasis(t("experiments.simple-pendulum.measure.start")).map((part, i) =>
                    part.strong ? <b key={i}>{part.text}</b> : <span key={i}>{part.text}</span>,
                  )}
                  ”
                </p>
              </div>
            )}
          </Picture>
        </div>
      </section>

      <section className={`${tile} pb-0`}>
        <Copy title={t("landing.bento.snapshots")} about={t("landing.bento.snapshots.about")} />
        <div className="-mx-7 mt-auto" aria-hidden="true">
          <Picture i={2} width={380} height={170} className="pa-bento-snaps">
            {(s) => (
              <div className="pa-snaps" data-on={s.on || undefined}>
                <span className="pa-snap" data-n="1" />
                <span className="pa-snap" data-n="2" />
                <span className="pa-snap pa-snap-top">
                  <span className="pa-snap-head">
                    <b>{t("landing.bento.snapshots.fig")}</b>
                    <span>{t("landing.bento.snapshots.caption")}</span>
                  </span>
                  <span className="pa-snap-art">
                    <Bar w="62%" h={8} tone={4} />
                    <Bar w="44%" h={8} tone={3} />
                    <Bar w="54%" h={8} tone={3} />
                  </span>
                  <span className="pa-snap-mark">
                    <Logo size={10} />
                    Physics Anatomy
                  </span>
                </span>
              </div>
            )}
          </Picture>
        </div>
      </section>

      <section className={tile}>
        <Copy title={t("landing.bento.exam")} about={t("landing.bento.exam.about")} />
        <Countdown minutes={data.examMinutes} />
      </section>
    </div>
  );
}

/** The T² against l sheet: the model's six points land, the fit line draws, g rolls in. */
function GraphSheet({ data, colour, on }: { data: BentoData; colour: boolean; on: boolean }) {
  const pal = colour ? graphPalette.colour : graphPalette.mono;
  const { points, slope, intercept, g } = data.graph;
  const X = (l: number) => 40 + ((l - 0.4) / 0.65) * 380;
  const Y = (v: number) => 196 - ((v - 1.5) / 2.8) * 176;
  const line = (l: number) => slope * l + intercept;
  const a = [X(0.55), Y(line(0.55))] as const;
  const b = [X(0.95), Y(line(0.95))] as const;
  let grid = "";
  for (let x = 40; x <= 420; x += 19) grid += `M${x} 20V196`;
  for (let y = 20; y <= 196; y += 16) grid += `M40 ${y}H420`;
  return (
    <div className="pa-sheet" data-on={on || undefined}>
      <svg viewBox="0 0 440 214" className="pa-sheet-graph" aria-hidden="true">
        <path d={grid} stroke={pal.gridMinor} strokeWidth="0.6" fill="none" />
        <path d="M40 20 V196 H420" stroke={pal.frame} strokeWidth="1" fill="none" />
        <polyline
          className="pa-sheet-triangle"
          points={`${a[0]},${a[1]} ${b[0]},${a[1]} ${b[0]},${b[1]} ${a[0]},${a[1]}`}
          fill={colour ? "color-mix(in srgb, var(--pa-topic-light) 14%, transparent)" : "none"}
          stroke={pal.triangle}
          strokeWidth="1"
          strokeDasharray="3 2"
        />
        <line
          className="pa-sheet-fit"
          pathLength={1}
          x1={X(0.45)}
          y1={Y(line(0.45))}
          x2={X(1.03)}
          y2={Y(line(1.03))}
          stroke={pal.fit}
          strokeWidth="2"
        />
        {points.map((p, i) => (
          <circle
            key={p.x}
            className="pa-sheet-point"
            style={{ transitionDelay: `${i * 90}ms` }}
            cx={X(p.x)}
            cy={Y(p.y)}
            r="4"
            fill={colour ? pal.point : graphPalette.mono.paper}
            stroke={pal.point}
            strokeWidth="1"
          />
        ))}
        <text x="230" y="211" textAnchor="middle" fontSize="10" fill={pal.label}>
          l / m
        </text>
        <text
          x="16"
          y="108"
          textAnchor="middle"
          fontSize="10"
          fill={pal.label}
          transform="rotate(-90 16 108)"
        >
          T² / s²
        </text>
      </svg>
      <div className="pa-sheet-result">
        <span className="pa-sheet-label">g</span>
        <span className="pa-sheet-value">
          <Roll delay={on ? 900 : 0}>{on ? g.toFixed(2) : "–"}</Roll>
        </span>
        <span className="pa-sheet-unit">m s⁻²</span>
        <span className="pa-sheet-slope">
          {t("landing.bento.slope", { slope: slope.toFixed(2) })}
        </span>
      </div>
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
