"use client";

/** The box of parts: press one and then a gap, or drag it there. */
import { PART_KINDS, PartPicture, type Gap, type PartKind } from "@pa/apparatus/circuit-bench";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/circuit-bench";
import { Tip } from "@pa/ui/components/tip";
import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";

/** How far a press moves before it is a drag, px. */
const DRAG = 8;

/** The empty gap under a point of the screen, and lighting it up on the bench and in the diagram. */
const gapAt = (x: number, y: number): Gap | undefined =>
  document
    .elementsFromPoint(x, y)
    .find((el): el is SVGElement => el instanceof SVGElement && Boolean(el.dataset.gap))?.dataset
    .gap;
const light = (gap: Gap | undefined) => {
  for (const el of document.querySelectorAll<SVGElement>(".cb-gap"))
    el.toggleAttribute("data-over", el.dataset.gap === gap);
};

export function PartsBox({
  hold,
  onHold,
  onDrop,
}: {
  hold: PartKind | null;
  onHold: (kind: PartKind | null) => void;
  onDrop: (kind: PartKind, gap: Gap) => void;
}) {
  const stop = useRef<(() => void) | null>(null);
  /** The press that ends a drag is not one more press on the button. */
  const dragged = useRef(false);
  useEffect(() => () => stop.current?.(), []);
  // A finger slides the box along instead: on a phone a part is pressed, then its gap.
  const down = (kind: PartKind) => (e: ReactPointerEvent) => {
    dragged.current = false;
    if (e.pointerType === "touch" || e.button !== 0) return;
    const [x, y] = [e.clientX, e.clientY];
    const move = (to: PointerEvent) => {
      if (!dragged.current && Math.hypot(to.clientX - x, to.clientY - y) < DRAG) return;
      if (!dragged.current) onHold(kind);
      dragged.current = true;
      light(gapAt(to.clientX, to.clientY));
    };
    const up = (to: PointerEvent) => {
      stop.current?.();
      if (!dragged.current) return;
      const gap = gapAt(to.clientX, to.clientY);
      if (gap) onDrop(kind, gap);
      else onHold(null);
    };
    stop.current = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      light(undefined);
      stop.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return PART_KINDS.map((kind) => (
    <Tip
      key={kind}
      side="top"
      name={t(`cb.part.${kind}` as MessageKey)}
      does={t(`cb.part.${kind}.does` as MessageKey)}
    >
      <button
        type="button"
        data-from-box={kind}
        aria-pressed={hold === kind}
        onPointerDown={down(kind)}
        onClick={() => {
          if (!dragged.current) onHold(hold === kind ? null : kind);
          dragged.current = false;
        }}
      >
        <PartPicture kind={kind} />
        {t(`cb.part.${kind}` as MessageKey)}
      </button>
    </Tip>
  ));
}
