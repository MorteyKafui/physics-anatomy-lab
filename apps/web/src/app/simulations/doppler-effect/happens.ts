/** What happens in each case: its formula, the numbers in it, what each quantity does, and why. */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/doppler-effect";

import type { Happens } from "../_screen/types";
import { layoutOf, readingsOf, SOUND, type DopplerState } from "./model";

const c1 = SOUND.toFixed(1);
const hz = (v: number) => `${v.toFixed(0)} Hz`;
const cm = (m: number) => `${(m * 100).toFixed(1)} cm`;
/** "343.2", or "(343.2 + 30)" with the sign the case has, whatever the speed. */
const sum = (toward: number, sign: 1 | -1, speed: number) =>
  toward ? `(${c1} ${toward * sign > 0 ? "+" : "−"} ${speed})` : c1;

/** How a value has changed, to the last figure shown: "longer", "shorter" or "the same". */
function change(from: string, to: string, up: boolean, words: readonly [MessageKey, MessageKey]) {
  return from === to ? t("dp.same") : t(words[up ? 0 : 1]);
}

export function happensOf(s: DopplerState): Happens {
  const r = readingsOf(s);
  const past = s.which === "past";
  const { siren, mic } = layoutOf(s);
  const row = (
    id: string,
    name: MessageKey,
    was: string,
    is: readonly string[],
    up: readonly boolean[],
    words: readonly [MessageKey, MessageKey],
  ) => ({
    id,
    name: t(name),
    value:
      past && is.length > 1
        ? t("dp.row.past", { was, to: is[0]!, from: is[1]! })
        : was === is[0]
          ? was
          : `${was} → ${is[0]}`,
    change:
      past && is.length > 1
        ? t("dp.row.change", {
            a: change(was, is[0]!, up[0]!, words),
            b: change(was, is[1]!, up[1]!, words),
          })
        : change(was, is[0]!, up[0]!, words),
  });
  return {
    title: t(`dp.case.${s.which}.title` as MessageKey),
    formulas: [
      {
        says: t(`dp.case.${s.which}.says` as MessageKey),
        formula: t(`dp.case.${s.which}.formula` as MessageKey),
        worked: past
          ? t("dp.worked.past", {
              to: `${s.pitch} × ${c1} ÷ (${c1} − ${s.siren}) = ${hz(r.heard)}`,
              from: `${s.pitch} × ${c1} ÷ (${c1} + ${s.siren}) = ${hz(r.gone)}`,
            })
          : // Coming closer adds the microphone's speed above the line, and takes the siren's off below it.
            `= ${s.pitch} × ${sum(mic.toward, 1, s.mic)} ÷ ${sum(siren.toward, -1, s.siren)} = ${hz(r.heard)}`,
      },
    ],
    rows: [
      row(
        "wave",
        "dp.row.wave",
        cm(r.own),
        past ? [cm(r.wave), cm(r.waveGone)] : [cm(r.wave)],
        [r.wave > r.own, r.waveGone > r.own],
        ["dp.longer", "dp.shorter"],
      ),
      row("sound", "dp.row.sound", `${c1} m/s`, [`${c1} m/s`], [false], ["dp.faster", "dp.slower"]),
      row(
        "meet",
        "dp.row.meet",
        `${c1} m/s`,
        [`${r.meet.toFixed(1)} m/s`],
        [r.meet > SOUND],
        ["dp.faster", "dp.slower"],
      ),
      row(
        "pitch",
        "dp.row.pitch",
        hz(s.pitch),
        past ? [hz(r.heard), hz(r.gone)] : [hz(r.heard)],
        [r.heard > s.pitch, r.gone > s.pitch],
        ["dp.higher", "dp.lower"],
      ),
    ],
    why: t(`dp.case.${s.which}.why` as MessageKey),
  };
}
