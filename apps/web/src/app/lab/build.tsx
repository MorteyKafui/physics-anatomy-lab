"use client";

import { BENCH_VIEWBOX, PENDULUM_LAB_VIEWBOX } from "@pa/apparatus";
import {
  PENDULUM_PARTS,
  readySlots,
  type Assembly,
  type PendulumPart,
  type PendulumSlot,
} from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

const P = "experiments.simple-pendulum";
export const partName = (p: PendulumPart) => t(`${P}.parts.${p}.name` as MessageKey);
export const partThe = (p: PendulumPart) => t(`${P}.parts.${p}.the` as MessageKey);
export const slotPhrase = (s: PendulumSlot) => t(`${P}.slots.${s}` as MessageKey);

/** "the base plate, the rod and the bob" */
export function listParts(parts: readonly PendulumPart[]): string {
  const names = parts.map(partThe);
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} ${t("lab.build.and")} ${names.at(-1)}`;
}

/** What the bench holds, for screen readers (master plan: a text description of the bench). */
export function benchDescription(a: Assembly): string {
  const on = PENDULUM_PARTS.filter((p) => a[p] !== undefined);
  return on.length ? t("lab.build.benchState", { list: listParts(on) }) : t("lab.build.benchEmpty");
}

/** A part being dragged from the tray, at a point on the screen. */
export interface Drag {
  part: PendulumPart;
  x: number;
  y: number;
  moved: boolean;
}

/**
 * Drag from the tray to the bench with any pointer. A press that does not move is left to the
 * button's click, so tapping a part and then a slot works the same as dragging it.
 */
export function useDragPart(onDrop: (part: PendulumPart, x: number, y: number) => void) {
  const [drag, setDrag] = useState<Drag>();
  const suppressClick = useRef(false);

  const start = useCallback(
    (part: PendulumPart, e: ReactPointerEvent) => {
      if (e.button !== 0) return;
      const origin = { x: e.clientX, y: e.clientY };
      let current: Drag = { part, ...origin, moved: false };
      const move = (ev: PointerEvent) => {
        const moved = current.moved || Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) > 6;
        current = { part, x: ev.clientX, y: ev.clientY, moved };
        if (moved) setDrag(current);
      };
      const up = (ev: PointerEvent) => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        setDrag(undefined);
        if (current.moved && ev.type === "pointerup") {
          // The browser may follow a drag with a click on the part; ignore that one only.
          suppressClick.current = true;
          setTimeout(() => (suppressClick.current = false), 0);
          onDrop(part, ev.clientX, ev.clientY);
        }
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    },
    [onDrop],
  );

  /** True once, for the click that ends a drag. */
  const takeSuppressedClick = () => {
    const was = suppressClick.current;
    suppressClick.current = false;
    return was;
  };

  return { drag, start, takeSuppressedClick };
}

export function DragGhost({ drag }: { drag: Drag | undefined }) {
  if (!drag?.moved) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 border border-primary bg-raised px-3 py-2 text-sm font-medium shadow-lg"
      style={{ left: drag.x, top: drag.y }}
    >
      {partName(drag.part)}
    </div>
  );
}

/** Where a point on the screen falls in the bench drawing's units. */
export function toFigure(box: HTMLElement, x: number, y: number) {
  const r = box.getBoundingClientRect();
  return {
    x: VIEW.x + ((x - r.left) / r.width) * VIEW.width,
    y: VIEW.y + ((y - r.top) / r.height) * VIEW.height,
  };
}

/** What the lab shows of the figure: the stand and the longest pendulum, not the bench legs. */
// The whole bench down to the floor, legs and all: nothing fades out (Mortey, 10 December 2026).
export const VIEW = {
  ...PENDULUM_LAB_VIEWBOX,
  height: Math.max(PENDULUM_LAB_VIEWBOX.height, BENCH_VIEWBOX.height - PENDULUM_LAB_VIEWBOX.y),
};
/** Slots a part can go to now. */
export const slotsFor = (a: Assembly, part: PendulumPart | undefined) =>
  part ? readySlots(a, part) : [];
