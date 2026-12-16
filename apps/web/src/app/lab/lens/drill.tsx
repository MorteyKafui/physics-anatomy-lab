"use client";

import { checkDialReading, type DialCheck } from "@pa/experiments";
import { t } from "@pa/i18n";
import { METRE_RULE, parallaxShift } from "@pa/instruments";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useId, useState } from "react";

const P = "experiments.lens.drill";
type Eye = "left" | "down" | "right";
/** How far off square-on an eye "from the side" looks, degrees, as in the lab. */
const SIDE_ANGLE = 30;

/**
 * Practise reading the bench's scale first (SkillDrill board), before the first reading: a
 * holder's index point close up over the scale, at a place this bench will really use, read to
 * the rule's 0.1 cm. Seen from the side, the point seems over another millimetre (parallax, by
 * the rule's own pointer height): only a reading looking straight down counts. Not marked; about
 * a minute; it can be skipped.
 */
export function LensScaleDrill({
  places,
  onDone,
}: {
  /** The places on the scale to read, cm: where this bench's holders will stand. */
  places: readonly number[];
  onDone: () => void;
}) {
  const id = useId();
  const [n, setN] = useState(0);
  const [eye, setEye] = useState<Eye>("left");
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<DialCheck | "parallax">();
  const place = places[n % places.length]!;
  const least = METRE_RULE.resolution;
  // The point stands a little above the scale, so from the side it seems further along (cm).
  const seem =
    eye === "down"
      ? 0
      : (eye === "left" ? 1 : -1) * parallaxShift(METRE_RULE.pointerHeight ?? 0, SIDE_ANGLE);
  const check = () =>
    setResult(eye === "down" ? checkDialReading(answer, place, least) : "parallax");
  const next = () => {
    setN((v) => v + 1);
    setEye("left");
    setAnswer("");
    setResult(undefined);
  };

  // The scale close up: 24 drawing units a centimetre, the place at the middle.
  const PX = 24;
  const mid = 180;
  const x = (cm: number) => mid + (cm - place) * PX;
  const ticks = [];
  for (let mm = Math.floor((place - 7) * 10); mm <= Math.ceil((place + 7) * 10); mm += 1) {
    const cm = mm / 10;
    const long = mm % 10 === 0 ? 26 : mm % 5 === 0 ? 18 : 11;
    ticks.push(
      <g key={mm}>
        <line x1={x(cm)} x2={x(cm)} y1={60} y2={60 + long} className="iso-line" />
        {mm % 10 === 0 && (
          <text x={x(cm)} y={104} textAnchor="middle" fontSize={13} className="pa-label">
            {cm.toFixed(0)}
          </text>
        )}
      </g>,
    );
  }
  const tip = x(place + seem);

  return (
    <div className="flex w-full max-w-[880px] flex-col gap-4" data-skill-drill>
      <div>
        <p className="text-sm text-muted-foreground">{t("lab.drill.kicker")}</p>
        <h2 className="font-display text-2xl font-bold">{t(`${P}.title`)}</h2>
        <p className="text-soft">{t(`${P}.text`)}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <figure className="flex flex-col items-center gap-3 overflow-hidden border border-border bg-surface p-2">
          <svg
            viewBox="0 0 360 130"
            role="img"
            aria-label={t(`${P}.faceLabel`, { eye: t(`${P}.eye.${eye}`) })}
            className="iso iso-svg pa-figure w-full overflow-hidden!"
          >
            <g data-material="rule">
              <rect x={0} y={56} width={360} height={60} className="iso-fill" />
            </g>
            {ticks}
            {/* The holder's index: a chrome point over the scale, the saddle behind it. */}
            <g data-material="aluminium">
              <rect x={tip - 30} y={0} width={60} height={34} className="iso-fill pa-card-frame" />
            </g>
            <g data-material="chrome">
              <path
                d={`M${tip - 9},34L${tip + 9},34L${tip},62Z`}
                className="iso-fill pa-card-frame"
              />
            </g>
          </svg>
          <div role="group" aria-label={t(`${P}.eyeLabel`)} className="flex border border-border">
            {(["left", "down", "right"] as const).map((e) => (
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
        </figure>
        <div className="flex flex-col gap-3">
          <span className="font-mono text-xs text-muted-foreground">
            {t("lab.drill.count", { n: (n % places.length) + 1, of: places.length })}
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
            <span className="font-mono text-sm text-muted-foreground">cm</span>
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
                  value: place.toFixed(1),
                  mm: (parallaxShift(METRE_RULE.pointerHeight ?? 0, SIDE_ANGLE) * 10).toFixed(1),
                })}
              </span>
            </div>
          )}
          {result && result !== "empty" && (
            <Button variant="outline" className="self-start" onClick={next}>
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
