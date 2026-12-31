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

/**
 * The drawing on a phone: the stand, the bench's top and the bob, filling the space beside the list
 * of parts (design/mockups/redesign/home-fixes.html, 1).
 */
const PHONE_VIEW = "102 -72 422 736";
/** The part a phone shows first: the one whose note says most about a wrong result. */
const FIRST: PendulumPart = "cork";

/**
 * True once the box comes within a screen of view. The section is laid out twice, for a phone and
 * for wider screens; the one that is hidden never comes into view, so it never draws its figure.
 */
function useComing() {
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
  return { box, near };
}

/** The slider that takes the stand apart, between its two words. */
function ApartSlider({
  apart,
  onApart,
  className,
}: {
  apart: number;
  onApart: (value: number) => void;
  className: string;
}) {
  const id = useId();
  return (
    <div className={`flex items-center font-semibold ${className}`}>
      <label htmlFor={id}>{t("landing.anatomy.assembled")}</label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        value={apart}
        aria-valuetext={t("landing.anatomy.valueText", { percent: apart })}
        onChange={(ev) => onApart(Number(ev.target.value))}
        className="h-6 min-w-0 flex-1 accent-[var(--pa-accent)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)] max-[1023px]:h-11"
      />
      <span aria-hidden="true">{t("landing.anatomy.apart")}</span>
    </div>
  );
}

const partAt = (target: EventTarget) => {
  const part = (target as Element).closest("[data-part]")?.getAttribute("data-part") ?? "";
  return isPart(part) ? part : null;
};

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
  return (
    <>
      <PhoneParts apart={apart} onApart={setApart} />
      <WideParts viewBox={viewBox} apart={apart} onApart={setApart} />
    </>
  );
}

/** On a phone: the figure beside the list, and the chosen part's note under both, on one screen. */
function PhoneParts({ apart, onApart }: { apart: number; onApart: (value: number) => void }) {
  const [on, setOn] = useState<PendulumPart>(FIRST);
  const { box, near } = useComing();
  return (
    <div className="border border-[var(--pa-paper-line)] bg-white min-[701px]:hidden">
      <div className="grid h-[364px] grid-cols-[minmax(0,1fr)_148px]">
        <div
          ref={box}
          data-figure="paper"
          className="pa-parts-figure"
          onClick={(e) => setOn(partAt(e.target) ?? on)}
        >
          {near && (
            <Suspense fallback={null}>
              <PendulumBench
                angle={0}
                stopwatchSeconds={0}
                viewBox={PHONE_VIEW}
                apart={apart / 100}
                highlight={on}
                label={t("landing.anatomy.figure")}
              />
            </Suspense>
          )}
        </div>
        <div
          role="group"
          aria-label={t("landing.anatomy.parts")}
          className="flex flex-col border-l border-[var(--pa-paper-line)]"
        >
          {PENDULUM_PARTS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={on === id}
              onClick={() => setOn(id)}
              className={`min-h-11 flex-1 border-b border-[var(--pa-paper-line)] px-3 text-left text-[15px] last:border-b-0 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--pa-accent)] ${
                on === id
                  ? "bg-[var(--pa-on-paper)] font-semibold text-[var(--pa-paper)]"
                  : "bg-transparent font-medium"
              }`}
            >
              {name(id)}
            </button>
          ))}
        </div>
      </div>
      <p
        role="status"
        className="m-0 flex min-h-[116px] flex-col border-t border-[var(--pa-paper-line)] bg-[var(--pa-paper-2)] px-4 py-3.5"
      >
        <b className="text-[17px] font-semibold">{name(on)}</b>
        <span className="text-[15px] leading-[1.45] text-[var(--pa-on-paper-muted)]">
          {note(on)}
        </span>
      </p>
      <ApartSlider
        apart={apart}
        onApart={onApart}
        className="gap-3 border-t border-[var(--pa-paper-line)] px-4 py-1.5 text-[15px]"
      />
    </div>
  );
}

/** On wider screens: the figure, with every part's note in a list beside it. */
function WideParts({
  viewBox,
  apart,
  onApart,
}: {
  viewBox: string;
  apart: number;
  onApart: (value: number) => void;
}) {
  const [on, setOn] = useState<PendulumPart | null>(null);
  const { box: figure, near } = useComing();
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [width, height] = viewBox.split(" ").slice(2).map(Number) as [number, number];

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
  }, [figure, on, apart, near]);

  const point = (e: ReactPointerEvent) => setOn(partAt(e.target));

  return (
    <div className="flex flex-wrap items-stretch gap-8 max-[700px]:hidden">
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
        <ApartSlider apart={apart} onApart={onApart} className="gap-4" />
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
