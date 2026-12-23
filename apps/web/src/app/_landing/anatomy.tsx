"use client";

import { PENDULUM_PARTS, simplePendulum, type PendulumPart } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/landing";
import { ANTICIPATED_EVENT } from "@pa/instruments";
import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

// The figure's drawing is large and shared with the lab. The section sits far down the page, so
// the drawing is fetched only once the section comes within a screen of view: never part of the
// first visit's download (the shell's 200 KB budget), and never inlined into the page's HTML (the
// offline pack's 3 MB budget).
const PendulumBench = lazy(() =>
  import("@pa/apparatus").then((m) => ({ default: m.PendulumBench })),
);

const name = (id: PendulumPart) => t(`landing.anatomy.${id}` as MessageKey);
/** Each part's note; the stopwatch's numbers come from the lab's stopwatch and timing model. */
const note = (id: PendulumPart) =>
  t(`landing.anatomy.${id}.note` as MessageKey, {
    leastCount: simplePendulum.stopwatch.resolution,
    reaction: ANTICIPATED_EVENT.meanDelay,
    swings: simplePendulum.swings,
  });

const isPart = (v: string | undefined): v is PendulumPart =>
  !!v && (PENDULUM_PARTS as readonly string[]).includes(v);

/** Where a part's note points: above the middle of the part as drawn, in the figure's box (%). */
function anchorOf(figure: HTMLElement, part: PendulumPart) {
  const box = figure.getBoundingClientRect();
  const shapes = [...figure.querySelectorAll(`[data-part="${part}"]`)].map((el) =>
    el.getBoundingClientRect(),
  );
  if (!shapes.length || !box.width) return null;
  const left = Math.min(...shapes.map((r) => r.left));
  const right = Math.max(...shapes.map((r) => r.right));
  const top = Math.min(...shapes.map((r) => r.top));
  return {
    x: (((left + right) / 2 - box.left) / box.width) * 100,
    y: ((top - box.top) / box.height) * 100,
  };
}

/**
 * "Every part has a job" (Main.dc.html): the simple pendulum drawn with the Anatomy kit, as the lab
 * draws it, pulled apart by a slider, and a note on every part. Pointing at a part, or focusing its
 * row, lights it and shows its note. The figure follows the slider; nothing moves by itself.
 */
export function Anatomy({ viewBox }: { viewBox: string }) {
  const [apart, setApart] = useState(55);
  const [on, setOn] = useState<PendulumPart | null>(null);
  const [near, setNear] = useState(false);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const figure = useRef<HTMLDivElement>(null);
  const slider = useId();
  const [width, height] = viewBox.split(" ").slice(2).map(Number) as [number, number];

  useEffect(() => {
    const el = figure.current;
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

  // The note follows its part as the figure moves apart.
  useEffect(() => {
    const el = figure.current;
    if (!el || !on) return;
    let frame = requestAnimationFrame(function place() {
      setAnchor(anchorOf(el, on));
      frame = requestAnimationFrame(place);
    });
    const stop = setTimeout(() => cancelAnimationFrame(frame), 900);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(stop);
    };
  }, [on, apart, near]);

  const point = (e: ReactPointerEvent) => {
    const part = (e.target as Element).closest("[data-part]")?.getAttribute("data-part") ?? "";
    setOn(isPart(part) ? part : null);
  };

  return (
    <div className="flex flex-wrap items-stretch gap-8">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4 border border-[var(--pa-paper-line)] bg-white p-6">
        <div
          ref={figure}
          data-figure="paper"
          className="pa-anatomy-figure relative"
          style={{ aspectRatio: `${width} / ${height}` }}
          onPointerMove={point}
          onPointerLeave={() => setOn(null)}
        >
          {near && (
            <Suspense fallback={null}>
              <PendulumBench
                angle={0}
                stopwatchSeconds={0}
                viewBox={viewBox}
                apart={apart / 100}
                highlight={on ?? undefined}
                label={t("landing.anatomy.figure")}
              />
            </Suspense>
          )}
          {on && anchor && (
            <div
              role="tooltip"
              className="pointer-events-none absolute z-[5] flex w-max max-w-[240px] -translate-x-1/2 -translate-y-[calc(100%+12px)] flex-col gap-[3px] bg-[var(--pa-on-paper)] px-[11px] py-[9px] text-[13px] leading-[1.4] text-[var(--pa-paper)]"
              style={{ left: `${anchor.x.toFixed(2)}%`, top: `${anchor.y.toFixed(2)}%` }}
            >
              <b className="font-semibold">{name(on)}</b>
              <span className="text-[var(--pa-text-soft)]">{note(on)}</span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <label htmlFor={slider} className="font-semibold">
            {t("landing.anatomy.assembled")}
          </label>
          <input
            id={slider}
            type="range"
            min={0}
            max={100}
            value={apart}
            aria-valuetext={t("landing.anatomy.valueText", { percent: apart })}
            onChange={(ev) => setApart(Number(ev.target.value))}
            className="h-6 flex-[1_1_200px] accent-[var(--pa-accent)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]"
          />
          <span className="font-semibold" aria-hidden="true">
            {t("landing.anatomy.apart")}
          </span>
        </div>
      </div>
      <ul className="m-0 flex min-w-0 flex-[1_1_340px] list-none flex-col gap-2 p-0">
        {PENDULUM_PARTS.map((id) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={on === id}
              onPointerEnter={() => setOn(id)}
              onPointerLeave={() => setOn(null)}
              onFocus={() => setOn(id)}
              onBlur={() => setOn(null)}
              className={`flex w-full flex-col gap-0.5 border px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)] ${
                on === id
                  ? "border-[var(--pa-accent)] bg-white"
                  : "border-[var(--pa-paper-line)] bg-transparent"
              }`}
            >
              <span className="text-[17px] font-semibold">{name(id)}</span>
              <span className="text-[15px] text-[var(--pa-on-paper-muted)]">{note(id)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
