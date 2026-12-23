"use client";

import { dialViewBox, OhmsLawFigure } from "@pa/apparatus/ohms-law-figure";
import { meterDrillReadings, type OhmsLawWorld } from "@pa/experiments";
import { t } from "@pa/i18n";
import { cn } from "@pa/ui";
import { useMemo, useState } from "react";

import { DialQuestion, DrillFrame, useDial } from "../drills/dial-drill";

const P = "experiments.ohms-law.drill";
type Meter = "ammeter" | "voltmeter";

/**
 * Practise reading the meters first (SkillDrill board), before the first reading: a dial close up
 * with its needle at a reading this bench will really give, and the student reads it to the least
 * count. It is not marked, takes about a minute, and can be skipped.
 */
export function OhmsLawDrill({ world, onDone }: { world: OhmsLawWorld; onDone: () => void }) {
  const [meter, setMeter] = useState<Meter>("ammeter");
  return (
    <DrillFrame title={t("lab.drill.title")} text={t(`${P}.text`)} onDone={onDone}>
      <div
        role="tablist"
        aria-label={t("lab.drill.title")}
        className="flex gap-5 border-b border-border"
      >
        {(["ammeter", "voltmeter"] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={meter === id}
            onClick={() => setMeter(id)}
            className={cn(
              "-mb-px border-b-2 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-ring",
              meter === id
                ? "border-primary font-semibold"
                : "border-transparent text-muted-foreground",
            )}
          >
            {t(`${P}.${id}.tab`)}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        <DialDrill key={meter} meter={meter} world={world} />
      </div>
    </DrillFrame>
  );
}

function DialDrill({ meter, world }: { meter: Meter; world: OhmsLawWorld }) {
  const spec = world[meter];
  const unit = meter === "ammeter" ? "A" : "V";
  const values = useMemo(
    () => meterDrillReadings(world).map((r) => (meter === "ammeter" ? r.current : r.voltage)),
    [world, meter],
  );
  const dial = useDial(values, spec.resolution);
  const places = Math.max(0, Math.ceil(-Math.log10(spec.resolution) - 1e-9));
  const frac = dial.shown / spec.scale![1];
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <figure className="overflow-hidden border border-border bg-surface p-1.5">
        <OhmsLawFigure
          viewBox={dialViewBox(meter)}
          parts={[meter]}
          ammeter={meter === "ammeter" ? frac : 0}
          voltmeter={meter === "voltmeter" ? frac : 0}
          label={t(`${P}.dialAlt`, { instrument: t(`${P}.${meter}.name`) })}
          className="w-full overflow-hidden!"
        />
      </figure>
      <DialQuestion
        dial={dial}
        steps={[
          t(`${P}.step1`, { least: spec.resolution, unit }),
          t(`${P}.step2`),
          t(`${P}.step3`, { places }),
        ]}
        ask={t(`${P}.${meter}.ask`)}
        unit={unit}
        said={(r) => {
          // A dial is read square on here: there is no other way to look at it.
          const key = r === "parallax" ? "wrong" : r;
          return {
            title: t(`${P}.result.${key}.title`),
            text: t(`${P}.result.${key}.text`, {
              value: dial.shown.toFixed(places),
              unit,
              least: spec.resolution,
            }),
          };
        }}
        onCheck={() => dial.check()}
        onNext={dial.next}
      />
    </div>
  );
}
