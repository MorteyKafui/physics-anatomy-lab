"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import { imageDistance, magnification } from "@pa/physics";
import { useId, useState } from "react";

import type { FixTry } from "./cards-data";

/** The lens on the What if tile, and how far the object can go from it, cm. */
const F = 15;
const NEAREST = 9;
const FURTHEST = 50;
/** The drawing: 1 cm is 6.4 units, with the lens at x = 330 on an axis at y = 128. */
const CM = 6.4;
const LENS = 330;
const AXIS = 128;
const TALL = 46;

const arrow = (x: number, tip: number) => {
  const barb = tip + 9 * Math.sign(AXIS - tip);
  return `M${x} ${AXIS}V${tip}M${x - 6} ${barb}L${x} ${tip}L${x + 6} ${barb}`;
};

/** What if: move the object, and the rays and the image follow. Drawn to scale across. */
export function WhatIfTile() {
  const id = useId();
  const [u, setU] = useState(28);
  const v = u === F ? Number.POSITIVE_INFINITY : imageDistance(u / 100, F / 100) * 100;
  const none = !Number.isFinite(v);
  const real = v > 0 && !none;
  const m = none ? 0 : magnification(u / 100, F / 100);
  const object = LENS - u * CM;
  const image = LENS + v * CM;
  const top = AXIS - TALL;
  const tip = AXIS + m * TALL;
  // Two rays from the object's tip: one parallel to the axis, bent through the focus, and one
  // straight through the middle of the lens. They stop at the image, or leave the picture.
  const end = real ? Math.min(LENS + 460, image) : LENS + 460;
  const past = end - LENS;
  const rays = [
    [top, top, top + (TALL * past) / (F * CM)],
    [top, AXIS, AXIS + (TALL * past) / (u * CM)],
  ];
  const size = Math.abs(m).toFixed(1);
  return (
    <div className="pa-whatif">
      <svg
        viewBox="0 0 700 246"
        role="img"
        aria-label={t(real ? "landing.whatIf.figure" : "landing.whatIf.figureNone", {
          u,
          v: v.toFixed(1),
        })}
      >
        <path className="axis" d={`M0 ${AXIS}H700`} />
        {[-1, 1].map((side) => (
          <circle key={side} className="focus" cx={LENS + side * F * CM} cy={AXIS} r="3.5" />
        ))}
        <path className="lens" d={`M${LENS} 26q17 102 0 204q-17-102 0-204`} />
        {rays.map(([a, b, c], i) => (
          <path key={i} className="ray" d={`M${object} ${a}L${LENS} ${b}L${end} ${c}`} />
        ))}
        {!real &&
          !none &&
          [top, AXIS].map((y) => (
            <path key={y} className="back" d={`M${LENS} ${y}L${image} ${tip}`} />
          ))}
        <path className="object" d={arrow(object, top)} />
        {!none && <path className="image" data-real={real} d={arrow(image, tip)} />}
      </svg>
      <div className="set">
        <label htmlFor={id}>
          {t("landing.whatIf.u")} <output>{u} cm</output>
        </label>
        <input
          id={id}
          type="range"
          min={NEAREST}
          max={FURTHEST}
          value={u}
          aria-valuetext={`${u} cm`}
          onChange={(e) => setU(Number(e.target.value))}
        />
        <p role="status">
          <b>
            {none
              ? t("landing.whatIf.none")
              : real
                ? t("landing.whatIf.real", { v: v.toFixed(1) })
                : t("landing.whatIf.virtual")}
          </b>{" "}
          {none
            ? t("landing.whatIf.noneWhy")
            : t(real ? "landing.whatIf.realWhy" : "landing.whatIf.virtualWhy", { size })}
        </p>
      </div>
    </div>
  );
}

/** Fix the experiment: one of the lab's own questions, each cause with the model's own verdict. */
export function FixTile({ question }: { question: FixTry }) {
  const [pick, setPick] = useState<number | null>(null);
  const chosen = pick === null ? undefined : question.causes[pick];
  return (
    <div className="pa-fix">
      <b>{question.title}</b>
      <div role="group" aria-label={question.label}>
        {question.causes.map((c, i) => (
          <button
            key={c.text}
            type="button"
            aria-pressed={pick === i}
            data-right={c.right}
            onClick={() => setPick(i)}
          >
            {c.text}
          </button>
        ))}
      </div>
      <p role="status" data-right={chosen?.right}>
        {chosen?.says ?? question.ask}
      </p>
    </div>
  );
}
