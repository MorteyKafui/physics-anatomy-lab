"use client";

import { t } from "@pa/i18n";
import { useEffect, useRef, useState } from "react";

import type { RunClock } from "./clock";

/**
 * A stopwatch in the visitor's own hand, to time ten bounces as in a laboratory. It counts the
 * apparatus's time, so slowing the motion does not spoil a reading, and Pause stops it with the rest.
 * Moving along the graph is looking back, not time passing, so it does not count that.
 */
export function Stopwatch({ clock, unit }: { clock: RunClock; unit: string }) {
  const [on, setOn] = useState(false);
  const digits = useRef<HTMLSpanElement>(null);
  /** What it showed when it was last stopped, and the clock's count when it was started. */
  const from = useRef({ shown: 0, passed: 0 });
  const reads = () => from.current.shown + (on ? clock.passed - from.current.passed : 0);
  useEffect(() => {
    if (!on) return;
    return clock.hear(() => {
      const now = from.current.shown + clock.passed - from.current.passed;
      if (digits.current) digits.current.textContent = `${now.toFixed(2)} ${unit}`;
    });
  }, [clock, on, unit]);
  const show = (value: number) => {
    from.current = { shown: value, passed: clock.passed };
    if (digits.current) digits.current.textContent = `${value.toFixed(2)} ${unit}`;
  };
  return (
    <div className="sim-watch-tool" role="group" aria-label={t("sim.stopwatch")}>
      <span ref={digits} data-stopwatch="">{`0.00 ${unit}`}</span>
      <button
        type="button"
        data-main=""
        onClick={() => {
          show(reads());
          setOn(!on);
        }}
      >
        {t(on ? "sim.stopwatch.stop" : "sim.stopwatch.start")}
      </button>
      <button type="button" onClick={() => show(0)}>
        {t("sim.stopwatch.zero")}
      </button>
    </div>
  );
}
