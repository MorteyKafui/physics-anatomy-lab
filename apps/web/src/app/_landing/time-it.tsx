"use client";

import { bobAngle, simplePendulum } from "@pa/experiments";
import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import { gFromPeriod, periodExact, recordedPeriod } from "@pa/physics";
import { LogoLoader } from "@pa/ui";
import { lazy, memo, Suspense, useEffect, useRef, useState, type RefObject } from "react";

import { stillPage } from "./use-lite";

/** The lab's room: the accepted g the visitor's value is compared with. */
const G = 9.81;
const L = simplePendulum.length;
const SWINGS = simplePendulum.swings;
/** The first precaution in the lab: keep the swing below about 10°. */
const SMALL_SWING_DEG = 10;
const DEG = Math.PI / 180;
/** Furthest the bob can be pulled: any wider and it leaves the drawing. */
const MAX_PULL = 32 * DEG;
/** Arrow keys move the bob by this much, radians (1°). */
const KEY_STEP = DEG;

/** The part of the lab's bench that is shown, in the drawing's own units. */
const VIEW = { x: 12, y: 52, w: 664, h: 700 } as const;
const VIEW_BOX = `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`;
/** Where the thread leaves the cork, and how far the bob goes sideways per metre, in the drawing. */
const PIVOT_X = 430.71;
const ALONG = 478.49;

// The lab's own bench. Its drawing is large, so it is fetched only as the section comes near: never
// part of the first visit's download (the shell's 200 KB budget).
const PendulumBench = lazy(() =>
  import("@pa/apparatus").then((m) => ({ default: m.PendulumBench })),
);
/** The stand, the bench and the stopwatch: drawn once, however long the bob swings. */
const Bench = memo(function Bench() {
  return (
    <PendulumBench layer="still" angle={0} stopwatchSeconds={0} length={L} viewBox={VIEW_BOX} />
  );
});

export interface Reading {
  /** Largest angle of the swing, whole degrees. */
  swingDeg: number;
  /** The period the visitor's count gives, s. */
  period: number;
  /** g from that period and the 0.800 m length. */
  g: number;
}

/**
 * What the visitor reads off (landing page brief, decision 4): the exact period of this swing from
 * packages/physics, what counting from zero or from one makes of it over the lab's 20 swings, and
 * the g that period gives. Nothing here is typed in.
 */
export function reading(amplitude: number, countFrom: 0 | 1): Reading {
  const exact = periodExact({ length: L, g: G, amplitude: Math.max(amplitude, 1e-6) });
  const period = recordedPeriod(exact, SWINGS, countFrom);
  return { swingDeg: Math.round((amplitude * 180) / Math.PI), period, g: gFromPeriod(L, period) };
}

/** The coach's line for a reading, as the lab would say it. */
export function coachLine(r: Reading, countFrom: 0 | 1): { text: string; good: boolean } {
  if (countFrom === 1) {
    const right = reading((r.swingDeg * Math.PI) / 180, 0);
    const percent = Math.round((r.g / right.g - 1) * 100);
    return {
      text: t("landing.timeIt.coach.fromOne", { timed: SWINGS - 1, swings: SWINGS, percent }),
      good: false,
    };
  }
  if (r.swingDeg > SMALL_SWING_DEG)
    return {
      text: t("landing.timeIt.coach.wide", { deg: r.swingDeg, limit: SMALL_SWING_DEG }),
      good: false,
    };
  const off = Math.max(0.1, (Math.abs(r.g - G) / G) * 100);
  return { text: t("landing.timeIt.coach.good", { percent: off.toFixed(1) }), good: true };
}

/** Drawn 30 times a second, as the lab's bench is on a low-cost phone: it keeps the time for taps. */
const FRAME_MS = 1000 / 30 - 2;

/** The bob's motion, kept out of React's state so a frame redraws the thread and the bob only. */
interface Swing {
  /** Where the visitor holds it, radians, or null once it is let go. */
  held: number | null;
  /** +1 when let go on the right, -1 on the left. */
  side: 1 | -1;
  amplitudeDeg: number;
  /** The exact period of this swing, s, worked out once when the bob is let go. */
  period: number;
  releasedAt: number;
  swinging: boolean;
}
const FIRST_DEG = simplePendulum.amplitudeDeg;
const periodOf = (deg: number) => periodExact({ length: L, g: G, amplitude: deg * DEG });

/** The thread and the bob: they follow the swing while they are on screen. */
function Bob({ swing }: { swing: RefObject<Swing> }) {
  const [angle, setAngle] = useState(FIRST_DEG * DEG);
  const at = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < FRAME_MS) return;
      last = now;
      const s = swing.current;
      if (s.held !== null) setAngle(s.held);
      else if (s.swinging)
        // bobAngle starts at the far left; a bob let go on the right starts mirrored.
        setAngle(-s.side * bobAngle((now - s.releasedAt) / 1000, s.period, s.amplitudeDeg));
    };
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry?.isIntersecting) raf = requestAnimationFrame(frame);
    });
    const box = at.current?.parentElement;
    if (box) {
      seen.observe(box);
      // Tells tests the bench is drawn and answers.
      box.closest("figure")?.setAttribute("data-ready", "true");
    }
    return () => {
      seen.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [swing]);
  return (
    <>
      <span ref={at} hidden />
      <PendulumBench
        layer="moving"
        angle={angle}
        stopwatchSeconds={0}
        length={L}
        viewBox={VIEW_BOX}
      />
    </>
  );
}

/**
 * "Time it yourself" (design/mockups/redesign/home.html): the lab's own pendulum, which the visitor
 * pulls aside and lets go, by pointer or by keyboard. It swings with the exact period from
 * packages/physics and the lab's own motion (bobAngle). Off screen it stops; in Lite mode or with
 * reduced motion it hangs still until the visitor lets it go.
 */
export function TimeIt() {
  const box = useRef<HTMLDivElement>(null);
  const [amplitude, setAmplitude] = useState(FIRST_DEG * DEG);
  const [countFrom, setCountFrom] = useState<0 | 1>(0);
  const [near, setNear] = useState(false);
  const swing = useRef<Swing>({
    held: null,
    side: 1,
    amplitudeDeg: FIRST_DEG,
    period: periodOf(FIRST_DEG),
    releasedAt: 0,
    swinging: false,
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    swing.current.swinging = !stillPage();
    swing.current.releasedAt = performance.now();
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        seen.disconnect();
      },
      { rootMargin: "10% 0px" },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const hold = (angle: number) => {
    swing.current.held = Math.max(-MAX_PULL, Math.min(MAX_PULL, angle));
  };
  const letGo = () => {
    const s = swing.current;
    if (s.held === null) return;
    const wide = Math.max(Math.abs(s.held), 0.01);
    s.side = s.held >= 0 ? 1 : -1;
    s.amplitudeDeg = wide / DEG;
    s.period = periodOf(s.amplitudeDeg);
    s.releasedAt = performance.now();
    s.held = null;
    s.swinging = true;
    setAmplitude(wide);
  };
  /** The angle that puts the bob under the pointer: the drawing is centred in its box. */
  const angleAt = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const scale = Math.min(r.width / VIEW.w, r.height / VIEW.h);
    const x = VIEW.x + VIEW.w / 2 + (e.clientX - r.left - r.width / 2) / scale;
    return Math.asin(Math.max(-0.9, Math.min(0.9, (x - PIVOT_X) / (ALONG * L))));
  };

  const r = reading(amplitude, countFrom);
  const coach = coachLine(r, countFrom);
  return (
    <figure className="pa-time">
      <div className="cap">
        <span>{t("landing.timeIt.figure")}</span>
        <span className="font-mono">l = {L.toFixed(3)} m</span>
      </div>
      <div
        ref={box}
        className="fig"
        tabIndex={0}
        role="slider"
        aria-label={t("landing.timeIt.canvas")}
        aria-valuemin={Math.round(-MAX_PULL / DEG)}
        aria-valuemax={Math.round(MAX_PULL / DEG)}
        aria-valuenow={r.swingDeg}
        aria-valuetext={t("landing.timeIt.valueText", { deg: r.swingDeg })}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          hold(angleAt(e));
        }}
        onPointerMove={(e) => swing.current.held !== null && hold(angleAt(e))}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        // Pulled aside by the keyboard and left there, it would hang in the air for good.
        onBlur={letGo}
        onKeyDown={(e) => {
          const s = swing.current;
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            const from = s.held ?? s.side * s.amplitudeDeg * DEG;
            hold(from + (e.key === "ArrowRight" ? KEY_STEP : -KEY_STEP));
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            letGo();
          }
        }}
      >
        {near && (
          <Suspense
            fallback={
              <span className="wait">
                <LogoLoader of="simple-pendulum" size={260} label={t("landing.timeIt.loading")} />
              </span>
            }
          >
            <Bench />
            <Bob swing={swing} />
          </Suspense>
        )}
      </div>
      <div className="read">
        <div>
          <span>{t("landing.timeIt.swing")}</span>
          <b>{r.swingDeg}°</b>
        </div>
        <div>
          <span>{t("landing.timeIt.period")}</span>
          <b>{r.period.toFixed(3)} s</b>
        </div>
        <div>
          <span>{t("landing.timeIt.g")}</span>
          <b data-good={coach.good}>{r.g.toFixed(2)}</b>
        </div>
      </div>
      <div className="from">
        <span id="count-from">{t("landing.timeIt.countFrom")}</span>
        <div role="group" aria-labelledby="count-from">
          {([0, 1] as const).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={countFrom === n}
              onClick={() => setCountFrom(n)}
            >
              {t(n ? "landing.timeIt.one" : "landing.timeIt.zero")}
            </button>
          ))}
        </div>
      </div>
      <p role="status" data-good={coach.good}>
        <b>{t("landing.timeIt.coach")} </b>
        {coach.text}
      </p>
    </figure>
  );
}
