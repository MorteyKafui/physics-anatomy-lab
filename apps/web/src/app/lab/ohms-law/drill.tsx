"use client";

import { dialViewBox, OhmsLawFigure } from "@pa/apparatus/ohms-law-figure";
import {
  checkDialReading,
  meterDrillReadings,
  type DialCheck,
  type OhmsLawWorld,
} from "@pa/experiments";
import { t } from "@pa/i18n";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useId, useMemo, useState } from "react";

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
    <div className="flex w-full max-w-[880px] flex-col gap-4" data-skill-drill>
      <div>
        <p className="text-sm text-muted-foreground">{t("lab.drill.kicker")}</p>
        <h2 className="font-display text-2xl font-bold">{t("lab.drill.title")}</h2>
        <p className="text-soft">{t(`${P}.text`)}</p>
      </div>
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
      <div className="flex flex-wrap gap-2">
        <Button onClick={onDone}>{t("lab.drill.done")}</Button>
        <Button variant="outline" onClick={onDone}>
          {t("lab.drill.skip")}
        </Button>
      </div>
    </div>
  );
}

function DialDrill({ meter, world }: { meter: Meter; world: OhmsLawWorld }) {
  const id = useId();
  const spec = world[meter];
  const unit = meter === "ammeter" ? "A" : "V";
  const values = useMemo(
    () => meterDrillReadings(world).map((r) => (meter === "ammeter" ? r.current : r.voltage)),
    [world, meter],
  );
  const [n, setN] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<DialCheck>();
  const shown = values[n % values.length]!;
  const places = Math.max(0, Math.ceil(-Math.log10(spec.resolution) - 1e-9));
  const fixed = shown.toFixed(places);
  const frac = shown / spec.scale![1];
  const next = () => {
    setN((v) => v + 1);
    setAnswer("");
    setResult(undefined);
  };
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
      <div className="flex flex-col gap-3">
        <span className="font-mono text-xs text-muted-foreground">
          {t("lab.drill.count", { n: (n % values.length) + 1, of: values.length })}
        </span>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-soft">
          <li>{t(`${P}.step1`, { least: spec.resolution, unit })}</li>
          <li>{t(`${P}.step2`)}</li>
          <li>{t(`${P}.step3`, { places })}</li>
        </ol>
        <label htmlFor={id} className="text-sm">
          {t(`${P}.${meter}.ask`)}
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
            onKeyDown={(e) => {
              if (e.key === "Enter") setResult(checkDialReading(answer, shown, spec.resolution));
            }}
            className="h-9 w-28 border border-input bg-background px-2 text-right font-mono focus-visible:outline-2 focus-visible:outline-ring"
          />
          <span className="font-mono text-sm text-muted-foreground">{unit}</span>
          <Button
            variant="outline"
            onClick={() => setResult(checkDialReading(answer, shown, spec.resolution))}
          >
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
              {t(`${P}.result.${result}.text`, { value: fixed, unit, least: spec.resolution })}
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
  );
}
