"use client";

import { PendulumBench } from "@pa/apparatus";
import { emphasis, t } from "@pa/i18n";
import "@pa/i18n/landing";
import { graphPalette, Logo } from "@pa/ui";
import { useSyncExternalStore, type ReactNode } from "react";

import type { BentoData } from "./cards-data";
import { STAGE_LOOK } from "./stage-look";
import { Roll } from "./stageshow-kit/motion/Roll";
import { Stage } from "./stageshow-kit/stage";
import type { Act } from "./stageshow-kit/act";
import { stillPage } from "./use-lite";

// The features grid's three pictures, drawn on the stageshow kit. Fetched only as the grid nears
// the screen (bento.tsx), so the kit is not part of the page's first download (the app shell's
// 200 KB budget, e2e performance.spec.ts).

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
/** The features stand side by side from this width (bento.tsx), and the voice tile is taller. */
const WIDE = "(min-width: 901px)";
const useWide = () =>
  useSyncExternalStore(
    (change) => {
      const wide = matchMedia(WIDE);
      wide.addEventListener("change", change);
      return () => wide.removeEventListener("change", change);
    },
    () => matchMedia(WIDE).matches,
    () => false,
  );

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

export function ResultsPicture({ data, colour }: { data: BentoData; colour: boolean }) {
  return (
    <Picture
      i={0}
      width={760}
      height={250}
      compact={{ below: 520, width: 358, height: 230 }}
      className="pa-bento-results"
    >
      {(s) => <GraphSheet data={data} colour={colour} on={s.on} />}
    </Picture>
  );
}

export function VoicePicture() {
  const wide = useWide();
  return (
    <Picture
      key={String(wide)}
      i={1}
      width={380}
      height={wide ? 236 : 170}
      className={`pa-bento-voice${wide ? " pa-bento-voice-tall" : ""}`}
    >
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
  );
}

export function SnapsPicture() {
  return (
    <Picture i={2} width={300} height={220} className="pa-bento-snaps">
      {(s) => (
        <div className="pa-snaps" data-on={s.on || undefined}>
          <span className="pa-snap" data-n="1" />
          <span className="pa-snap" data-n="2" />
          <span className="pa-snap pa-snap-top">
            <span className="pa-snap-head">
              <b>{t("landing.bento.snapshots.fig")}</b>
              <span>{t("landing.bento.snapshots.caption")}</span>
            </span>
            <span className="pa-snap-art" data-figure="paper">
              <PendulumBench angle={0} stopwatchSeconds={0} />
            </span>
            <span className="pa-snap-mark">
              <Logo size={10} />
              Physics Anatomy
            </span>
          </span>
        </div>
      )}
    </Picture>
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
