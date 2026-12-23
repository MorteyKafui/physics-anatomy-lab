"use client";

import { t } from "@pa/i18n";
import { METRE_RULE, parallaxShift } from "@pa/instruments";
import { useState } from "react";

import { DialQuestion, DrillFrame, EyeButtons, useDial } from "../drills/dial-drill";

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
  const least = METRE_RULE.resolution;
  const dial = useDial(places, least);
  const [eye, setEye] = useState<Eye>("left");
  const place = dial.shown;
  // The point stands a little above the scale, so from the side it seems further along (cm).
  const seem =
    eye === "down"
      ? 0
      : (eye === "left" ? 1 : -1) * parallaxShift(METRE_RULE.pointerHeight ?? 0, SIDE_ANGLE);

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
    <DrillFrame title={t(`${P}.title`)} text={t(`${P}.text`)} onDone={onDone}>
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
          <EyeButtons
            label={t(`${P}.eyeLabel`)}
            eyes={["left", "down", "right"]}
            eye={eye}
            name={(e) => t(`${P}.eye.${e}`)}
            onEye={(e) => {
              setEye(e);
              dial.unsay();
            }}
          />
        </figure>
        <DialQuestion
          dial={dial}
          steps={[t(`${P}.step1`), t(`${P}.step2`, { least }), t(`${P}.step3`)]}
          ask={t(`${P}.ask`)}
          unit="cm"
          said={(r) => ({
            title: t(`${P}.result.${r}.title`),
            text: t(`${P}.result.${r}.text`, {
              value: place.toFixed(1),
              mm: (parallaxShift(METRE_RULE.pointerHeight ?? 0, SIDE_ANGLE) * 10).toFixed(1),
            }),
          })}
          onCheck={() => dial.check(eye === "down")}
          onNext={() => {
            dial.next();
            setEye("left");
          }}
        />
      </div>
    </DrillFrame>
  );
}
