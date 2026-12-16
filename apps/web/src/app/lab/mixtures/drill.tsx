"use client";

import { checkDialReading, MIXTURES_THERMOMETER, type DialCheck } from "@pa/experiments";
import { t } from "@pa/i18n";
// The drill's own words load with it (the lab's JavaScript budget).
import "@pa/i18n/mixtures-drill";
import { parallaxShift } from "@pa/instruments";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useId, useState } from "react";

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
  const id = useId();
  const [n, setN] = useState(0);
  const [eye, setEye] = useState<Eye>("above");
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<DialCheck | "parallax">();
  const reading = readings[n % readings.length]!;
  const least = MIXTURES_THERMOMETER.resolution;
  const seem = parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, EYE[eye]);
  const check = () =>
    setResult(eye === "level" ? checkDialReading(answer, reading, least) : "parallax");
  return (
    <div className="flex w-full max-w-[880px] flex-col gap-4" data-skill-drill>
      <div>
        <p className="text-sm text-muted-foreground">{t("lab.drill.kicker")}</p>
        <h2 className="font-display text-2xl font-bold">{t(`${P}.title`)}</h2>
        <p className="text-soft">{t(`${P}.text`)}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col items-center gap-3">
          <ThermometerCloseUp
            reading={reading}
            seem={seem}
            caption={t(`${P}.faceLabel`, { eye: t(`${P}.eye.${eye}`) })}
          />
          <div role="group" aria-label={t(`${P}.eyeLabel`)} className="flex border border-border">
            {(["above", "level", "below"] as const).map((e) => (
              <button
                key={e}
                type="button"
                aria-pressed={eye === e}
                onClick={() => {
                  setEye(e);
                  setResult(undefined);
                }}
                className={cn(
                  "px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring",
                  eye === e && "bg-foreground text-background",
                )}
              >
                {t(`${P}.eye.${e}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <span className="font-mono text-xs text-muted-foreground">
            {t("lab.drill.count", { n: (n % readings.length) + 1, of: readings.length })}
          </span>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-soft">
            <li>{t(`${P}.step1`)}</li>
            <li>{t(`${P}.step2`, { least })}</li>
            <li>{t(`${P}.step3`)}</li>
          </ol>
          <label htmlFor={id} className="text-sm">
            {t(`${P}.ask`)}
          </label>
          <div className="flex items-center gap-2">
            <input
              id={id}
              inputMode="decimal"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                setResult(undefined);
              }}
              onKeyDown={(e) => e.key === "Enter" && check()}
              className="h-9 w-28 border border-input bg-background px-2 text-right font-mono focus-visible:outline-2 focus-visible:outline-ring"
            />
            <span className="font-mono text-sm text-muted-foreground">°C</span>
            <Button variant="outline" onClick={check}>
              {t("lab.drill.check")}
            </Button>
          </div>
          {result && result !== "empty" && (
            <div
              role="status"
              className={cn(
                "flex flex-col gap-1 border p-3 text-sm",
                result === "right" ? "border-ok" : "border-warn bg-warn-wash",
              )}
            >
              <span className="font-semibold">{t(`${P}.result.${result}.title`)}</span>
              <span>
                {t(`${P}.result.${result}.text`, {
                  value: reading.toFixed(1),
                  celsius: Math.abs(
                    parallaxShift(MIXTURES_THERMOMETER.pointerHeight ?? 0, 20),
                  ).toFixed(1),
                })}
              </span>
            </div>
          )}
          {result && result !== "empty" && (
            <Button
              variant="outline"
              className="self-start"
              onClick={() => {
                setN((v) => v + 1);
                setEye("above");
                setAnswer("");
                setResult(undefined);
              }}
            >
              {t("lab.drill.another")}
            </Button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onDone}>{t("lab.drill.done")}</Button>
        <Button variant="outline" onClick={onDone}>
          {t("lab.drill.skip")}
        </Button>
      </div>
    </div>
  );
}
