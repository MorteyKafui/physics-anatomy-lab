"use client";

import { MIXTURES_THERMOMETER } from "@pa/experiments";
import { t } from "@pa/i18n";
// The drill's own words load with it (the lab's JavaScript budget).
import "@pa/i18n/mixtures-drill";
import { parallaxShift } from "@pa/instruments";
import { useState } from "react";

import { DialQuestion, DrillFrame, EyeButtons, useDial } from "../drills/dial-drill";
import { ThermometerCloseUp } from "./bench";

const P = "experiments.mixtures.drill";
type Eye = "above" | "level" | "below";
/** How far off level an eye above or below looks, degrees, as in the labs. */
const EYE = { above: 20, level: 0, below: -20 } as const;

/**
 * Practise reading the thermometer first (SkillDrill board), before the first reading: the stem
 * close up with the mercury at a temperature this bench will really show, read to 0.1 °C. From
 * above or below the column seems to sit at another division, by the thermometer's own parallax
 * (packages/instruments); only a reading with the eye level counts. Not marked; it can be skipped.
 */
export function MixturesThermometerDrill({
  readings,
  onDone,
}: {
  /** The temperatures to read, °C, to 0.1 °C: ones this bench will really show. */
  readings: readonly number[];
  onDone: () => void;
}) {
  const least = MIXTURES_THERMOMETER.resolution;
  const dial = useDial(readings, least);
  const [eye, setEye] = useState<Eye>("above");
  const seem = parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, EYE[eye]);
  return (
    <DrillFrame title={t(`${P}.title`)} text={t(`${P}.text`)} onDone={onDone}>
      <div className="grid gap-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col items-center gap-3">
          <ThermometerCloseUp
            reading={dial.shown}
            seem={seem}
            caption={t(`${P}.faceLabel`, { eye: t(`${P}.eye.${eye}`) })}
          />
          <EyeButtons
            label={t(`${P}.eyeLabel`)}
            eyes={["above", "level", "below"]}
            eye={eye}
            name={(e) => t(`${P}.eye.${e}`)}
            onEye={(e) => {
              setEye(e);
              dial.unsay();
            }}
          />
        </div>
        <DialQuestion
          dial={dial}
          steps={[t(`${P}.step1`), t(`${P}.step2`, { least }), t(`${P}.step3`)]}
          ask={t(`${P}.ask`)}
          unit="°C"
          said={(r) => ({
            title: t(`${P}.result.${r}.title`),
            text: t(`${P}.result.${r}.text`, {
              value: dial.shown.toFixed(1),
              celsius: Math.abs(
                parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, EYE.above),
              ).toFixed(1),
            }),
          })}
          onCheck={() => dial.check(eye === "level")}
          onNext={() => {
            dial.next();
            setEye("above");
          }}
        />
      </div>
    </DrillFrame>
  );
}
