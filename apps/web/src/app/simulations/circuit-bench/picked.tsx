"use client";

/** The part the visitor is looking at: what it carries, and what can be done to it. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/circuit-bench";

import {
  alter,
  ampsText,
  CELL,
  flip,
  RATING,
  remove,
  shownOf,
  voltsText,
  wattsText,
  type BenchState,
} from "./model";

export function PickedPart({
  state: s,
  onChange,
}: {
  state: BenchState;
  onChange: (next: BenchState) => void;
}) {
  const gap = s.pick;
  const part = gap ? s.parts[gap] : undefined;
  if (!gap || !part) return null;
  const live = shownOf(s).each[gap]!;
  const unmarked = s.secret && part.kind === "resistor";
  const about =
    part.kind === "cell"
      ? t("cb.about.cell", { r: CELL.inside })
      : part.kind === "lamp"
        ? t("cb.about.lamp")
        : part.kind === "fuse"
          ? t(part.blown ? "cb.about.melted" : "cb.about.fuse", { a: RATING })
          : unmarked
            ? t("cb.about.unmarked")
            : "";
  const first: readonly [string, BenchState] | undefined =
    part.kind === "switch"
      ? [t(part.open ? "cb.switch.close" : "cb.switch.open"), flip(s)]
      : part.kind === "cell"
        ? [t("cb.turn"), alter(s, gap, { turned: !part.turned })]
        : part.blown
          ? [t("cb.mend"), alter(s, gap, { blown: false })]
          : undefined;
  return (
    <section className="sim-picked" aria-label={t("cb.picked")} data-picked-part={part.kind}>
      <div>
        <h3>{t(`cb.part.${part.kind}` as MessageKey)}</h3>
        <span className="sim-muted">{about}</span>
      </div>
      {!unmarked && (
        <dl>
          <div>
            <dt>{t("cb.picked.current")}</dt>
            <dd>{ampsText(live.amps)}</dd>
          </div>
          <div>
            <dt>{t("cb.picked.volts")}</dt>
            <dd>{voltsText(Math.abs(live.volts))}</dd>
          </div>
          <div>
            <dt>{t("cb.picked.power")}</dt>
            <dd>{wattsText(Math.abs(live.amps * live.volts))}</dd>
          </div>
        </dl>
      )}
      {!s.secret && (
        <div className="sim-acts">
          {first && (
            <div>
              <button type="button" className="sim-act" onClick={() => onChange(first[1])}>
                {first[0]}
              </button>
            </div>
          )}
          <div>
            <button type="button" className="sim-act" onClick={() => onChange(remove(s, gap))}>
              {t("cb.off")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
