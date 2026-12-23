"use client";

// The bench view and the parts tray, loaded the first time a step shows the bench (lazy-panels.tsx):
// the first screen, Question, does not need them, which keeps the lab inside its JavaScript budget.

import { Magnifier, PendulumBench, slotPoint, type PendulumBenchProps } from "@pa/apparatus";
import {
  CORRECT_ASSEMBLY,
  PENDULUM_PARTS,
  waitsFor,
  type Assembly,
  type PendulumPart,
  type PendulumSlot,
} from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { CheckIcon } from "@pa/ui/icons";
import {
  memo,
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";

import { VIEW, partName, partThe, slotPhrase, toFigure } from "./build";

import { BENCH_FIT, BenchView, benchShape } from "./bench-view";

const P = "experiments.simple-pendulum";

/**
 * The still layer of the bench, drawn again only when what is on the bench changes, not at every
 * tick of the swing (the bench props carry the angle and the stopwatch, which this layer ignores).
 */
const StillBench = memo(
  function StillBench({ bench }: { bench: PendulumBenchProps }) {
    return (
      <PendulumBench
        viewBox={VIEW_BOX}
        {...bench}
        layer="still"
        className="block h-auto w-full [will-change:transform]"
      />
    );
  },
  (a, b) =>
    a.bench.assembly === b.bench.assembly &&
    a.bench.length === b.bench.length &&
    a.bench.lit === b.bench.lit &&
    a.bench.wrong === b.bench.wrong &&
    a.bench.label === b.bench.label &&
    a.bench.letters === b.bench.letters &&
    a.bench.highlight === b.bench.highlight,
);

const VIEW_BOX = `${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/**
 * The bench with what the student has built, the slots the held part can go to (as buttons, so
 * a keyboard or a tap can place it), and the magnifier. While it is built, the finished stand
 * shows faintly over it, so the bench is never empty and the student sees what they are making.
 */
export function BenchStage({
  box,
  bench,
  slots,
  held,
  onPlace,
  magnifier,
  onMagnifier,
  target = false,
  onCount,
  count,
}: {
  box: RefObject<HTMLDivElement | null>;
  bench: PendulumBenchProps;
  /** Slot buttons to show: where the held part can go. */
  slots: readonly PendulumSlot[];
  held: PendulumPart | undefined;
  onPlace: (slot: PendulumSlot) => void;
  magnifier: { x: number; y: number } | undefined;
  onMagnifier: (at: { x: number; y: number }) => void;
  /** Show the finished stand faintly, as the target, while the bench is built. */
  target?: boolean;
  /** While the stopwatch runs: a press on the bob counts a pass. */
  onCount?: (() => void) | undefined;
  /** The count, called aloud, beside the bob (only with sound on). */
  count?: ReactNode;
}) {
  const firstSlot = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (held) firstSlot.current?.focus();
  }, [held]);

  // Where the bob hangs at rest: the middle of its swing.
  const bob = slotPoint("thread-end", bench.assembly, bench.length);

  const onKey = (e: ReactKeyboardEvent) => {
    if (!magnifier) return;
    const step = 10;
    const d = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[e.key];
    if (!d) return;
    e.preventDefault();
    onMagnifier({
      x: Math.min(VIEW.x + VIEW.width, Math.max(VIEW.x, magnifier.x + d[0]!)),
      y: Math.min(VIEW.y + VIEW.height, Math.max(VIEW.y, magnifier.y + d[1]!)),
    });
  };

  return (
    <BenchView>
      <div
        ref={box}
        className={cn("relative mx-auto max-w-[420px] outline-offset-4 md:max-w-none", BENCH_FIT)}
        style={benchShape(VIEW)}
        tabIndex={magnifier ? 0 : undefined}
        role={magnifier ? "group" : undefined}
        aria-label={magnifier ? t("lab.magnifier.on") : undefined}
        onKeyDown={onKey}
        onPointerMove={(e) => {
          if (magnifier && box.current) onMagnifier(toFigure(box.current, e.clientX, e.clientY));
        }}
      >
        {/* The still apparatus on its own layer, and what moves drawn over it in a light SVG of
          its own, so a frame of the swing repaints only the thread, the bob and the display. */}
        <StillBench bench={bench} />
        <PendulumBench
          viewBox={VIEW_BOX}
          {...bench}
          label={undefined}
          layer="moving"
          className="pointer-events-none absolute inset-0 block h-auto w-full"
        />
        {target && (
          <div
            aria-hidden
            data-bench-target
            className="pointer-events-none absolute inset-0 opacity-20"
          >
            <PendulumBench
              angle={0}
              stopwatchSeconds={0}
              {...(bench.length === undefined ? {} : { length: bench.length })}
              viewBox={VIEW_BOX}
              className="block h-auto w-full"
            />
          </div>
        )}
        {held &&
          slots.map((s, i) => {
            const p = slotPoint(s, bench.assembly);
            return (
              <button
                key={s}
                ref={i === 0 ? firstSlot : undefined}
                type="button"
                data-bench-slot={s}
                // At Auto the right place is the one marked as the next step.
                aria-current={target && s === CORRECT_ASSEMBLY[held] ? "step" : undefined}
                aria-label={t("lab.build.place", { part: partThe(held), slot: slotPhrase(s) })}
                className="absolute size-11 -translate-x-1/2 -translate-y-1/2 focus-visible:outline-2 focus-visible:outline-ring"
                style={{
                  left: pct(p.x - VIEW.x, VIEW.width),
                  top: pct(p.y - VIEW.y, VIEW.height),
                }}
                onClick={() => onPlace(s)}
              />
            );
          })}
        {(onCount || count) && (
          <div
            className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center"
            style={{ left: pct(bob.x - VIEW.x, VIEW.width), top: pct(bob.y - VIEW.y, VIEW.height) }}
          >
            {onCount && (
              // Wide enough to press without chasing the bob as it swings. A phone has the button in
              // the guide, beside Stop.
              <button
                type="button"
                data-tour="count"
                aria-label={t("lab.readout.countPass")}
                aria-keyshortcuts="Space"
                className="hidden h-28 w-44 cursor-pointer md:block touch-manipulation focus-visible:outline-2 focus-visible:outline-ring"
                onClick={onCount}
              />
            )}
            {count && <div className="pointer-events-none absolute left-full -ml-4">{count}</div>}
          </div>
        )}
        {magnifier && (
          <Magnifier at={magnifier} figure={VIEW}>
            {(viewBox) => (
              <PendulumBench {...bench} label={undefined} viewBox={viewBox} className="size-full" />
            )}
          </Magnifier>
        )}
      </div>
    </BenchView>
  );
}

/** The parts tray: every part, what it does, and whether it is on the bench. */
export function PartsTray({
  assembly,
  held,
  lit,
  locked,
  status,
  whatParams,
  onPick,
  onPointerDown,
  onRemove,
  notice,
}: {
  assembly: Assembly;
  held: PendulumPart | undefined;
  /** The part to touch next, gently lit (master plan, "Centre: the bench"). */
  lit: PendulumPart | undefined;
  locked: boolean;
  status: string | undefined;
  whatParams: Record<string, string | number>;
  onPick: (part: PendulumPart) => void;
  onPointerDown: (part: PendulumPart, e: ReactPointerEvent) => void;
  onRemove: (part: PendulumPart) => void;
  /** The coach's note on a wrong action, at the top of the tray beside the bench. */
  notice?: ReactNode;
}) {
  return (
    <section
      data-tour="tray"
      aria-label={t("lab.build.tray")}
      className="flex w-full flex-col gap-2.5 border border-border bg-background p-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-semibold">{t("lab.build.tray")}</h2>
        <p className="text-xs text-muted-foreground">{t("lab.build.trayHint")}</p>
      </div>
      {notice}
      <ul className="grid grid-cols-2 gap-1.5 sm:max-md:grid-cols-4">
        {PENDULUM_PARTS.map((part) => {
          const placed = assembly[part] !== undefined;
          const needs = waitsFor(assembly, part);
          return (
            <li
              key={part}
              data-part={part}
              className={cn(
                "flex min-h-16 border bg-background",
                part === lit && !placed ? "border-primary" : "border-border",
                held === part && "border-primary bg-accent-wash",
              )}
            >
              {placed ? (
                <div className="flex flex-1 flex-col justify-between gap-0.5 py-2 pl-2.5">
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <CheckIcon className="size-3.5 text-ok" aria-hidden />
                    {partName(part)}
                  </span>
                  <span className="text-xs text-muted-foreground">{t("lab.build.onBench")}</span>
                  <span>
                    {!locked && (
                      <Button
                        variant="link"
                        size="xs"
                        className="-my-2.5 -ml-2.5 h-11 px-2.5"
                        aria-label={t("lab.build.takeOffPart", { part: partThe(part) })}
                        onClick={() => onRemove(part)}
                      >
                        {t("lab.build.takeOff")}
                      </Button>
                    )}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={locked}
                  aria-pressed={held === part}
                  aria-current={part === lit ? "step" : undefined}
                  aria-describedby={`what-${part}`}
                  className="flex flex-1 touch-none flex-col justify-between gap-0.5 px-2.5 py-2 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
                  onPointerDown={(e) => !locked && onPointerDown(part, e)}
                  onClick={() => onPick(part)}
                >
                  <span className="text-sm font-medium">{partName(part)}</span>
                  <span className="text-xs text-muted-foreground">
                    {needs ? t("lab.build.waitsFor", { part: partThe(needs) }) : " "}
                  </span>
                </button>
              )}
              {!placed && (
                <span id={`what-${part}`} className="sr-only">
                  {t(`${P}.parts.${part}.what` as MessageKey, whatParams)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {/* Two lines, so what it says never moves the parts or the button under them. */}
      <p role="status" className="min-h-10 text-sm text-soft">
        {status}
      </p>
    </section>
  );
}
