"use client";

// The Ohm's law bench, loaded the first time a step shows it (the Question step does not), so
// the lab stays inside its JavaScript budget.

import {
  OHMS_LAW_LAB_VIEWBOX,
  OhmsLawFigure,
  terminalAt,
  type OhmsLawFigureProps,
} from "@pa/apparatus/ohms-law-figure";
import { TERMINALS, type Terminal } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import { FigureViewport } from "@pa/ui/components/figure-viewport";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

const V = OHMS_LAW_LAB_VIEWBOX;
const VIEW_WORDS = {
  label: t("figure.view.label"),
  zoomIn: t("figure.view.zoomIn"),
  zoomOut: t("figure.view.zoomOut"),
  fit: t("figure.view.fit"),
  lineDrawing: t("figure.view.line"),
};
const terminalName = (x: Terminal) => t(`experiments.ohms-law.terminals.${x}` as MessageKey);

/**
 * The bench in a view that zooms and pans, in real colour (the line drawing a switch away), with
 * a real button over every terminal while wiring: tap, click or Enter to choose one and then
 * another, or drag from one to the other.
 */
export function OhmsLawBenchStage({
  figure,
  wiring,
  chosen,
  cue,
  onChoose,
  onJoin,
  onCancel,
}: {
  figure: OhmsLawFigureProps;
  /** Show the terminals as buttons. */
  wiring: boolean;
  /** The terminal chosen as a lead's first end. */
  chosen: Terminal | undefined;
  /** The terminal the coach points to next (Auto, or Show me): marked as the current step. */
  cue?: Terminal | undefined;
  onChoose: (t: Terminal) => void;
  onJoin: (a: Terminal, b: Terminal) => void;
  onCancel: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const [drag, setDrag] = useState<{ from: Terminal; to: { x: number; y: number } }>();
  const jockey = figure.jockey ?? { at: 0.5, pressed: false };
  const length = figure.wireLength ?? 1;

  const toDrawing = (clientX: number, clientY: number) => {
    const r = box.current!.getBoundingClientRect();
    return {
      x: V.x + ((clientX - r.left) / r.width) * V.width,
      y: V.y + ((clientY - r.top) / r.height) * V.height,
    };
  };
  const startDrag = (x: Terminal, e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    dragged.current = false;
    const origin = { x: e.clientX, y: e.clientY };
    const move = (ev: PointerEvent) => {
      if (!dragged.current && Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < 6) return;
      dragged.current = true;
      setDrag({ from: x, to: toDrawing(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (dragged.current) {
        setDrag(undefined);
        const under = document
          .elementFromPoint(ev.clientX, ev.clientY)
          ?.closest("[data-terminal-button]");
        const target = under?.getAttribute("data-terminal-button") as Terminal | null;
        if (target && target !== x) onJoin(x, target);
        // The click that follows a drag is not a choice.
        setTimeout(() => (dragged.current = false), 0);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <FigureViewport
      words={VIEW_WORDS}
      className="w-full"
      style={{ maxWidth: `min(920px, max(320px, calc((100dvh - 250px) * ${V.width / V.height})))` }}
    >
      <div
        ref={box}
        className="relative w-full"
        style={{ aspectRatio: `${V.width} / ${V.height}` }}
      >
        <OhmsLawFigure
          {...figure}
          {...(drag ? { pending: drag } : {})}
          className="absolute inset-0 block size-full"
        />
        {wiring &&
          TERMINALS.map((x) => {
            const p = terminalAt(x, jockey, length);
            return (
              <button
                key={x}
                type="button"
                data-terminal-button={x}
                aria-label={terminalName(x)}
                aria-pressed={chosen === x}
                aria-current={cue === x ? "step" : undefined}
                onPointerDown={(e) => startDrag(x, e)}
                onClick={() => {
                  if (!dragged.current) onChoose(x);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") onCancel();
                }}
                className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 touch-none focus-visible:outline-2 focus-visible:outline-ring"
                style={{
                  left: `${((p.x - V.x) / V.width) * 100}%`,
                  top: `${((p.y - V.y) / V.height) * 100}%`,
                  // At least 24 px to tap (WCAG 2.2 target size); the figure keeps terminals far enough apart
                  // that two buttons never overlap, even on a phone.
                  width: "clamp(24px, 3.2%, 40px)",
                }}
              />
            );
          })}
      </div>
    </FigureViewport>
  );
}
