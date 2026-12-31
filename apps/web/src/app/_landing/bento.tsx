"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";

import "./bento.css";
import { FixTile, WhatIfTile } from "./bento-tries";
import type { BentoData } from "./cards-data";
import { useNear } from "./use-near";

const pictures = () => import("./bento-pictures");
const ResultsPicture = lazy(() => pictures().then((m) => ({ default: m.ResultsPicture })));
const VoicePicture = lazy(() => pictures().then((m) => ({ default: m.VoicePicture })));
const SnapsPicture = lazy(() => pictures().then((m) => ({ default: m.SnapsPicture })));

/** Holds a picture's place, at its proportions, until it comes within a screen of view. */
function Near({ className, children }: { className: string; children: ReactNode }) {
  const { box, near } = useNear();
  const hold = <div className="size-full" />;
  return (
    <div ref={box} className={className}>
      {near ? <Suspense fallback={hold}>{children}</Suspense> : hold}
    </div>
  );
}

// The features grid, planned as stageshow's bento rules ask (references/bento.md), before any
// tile was built:
//
//   Tile          Span    Kind        The one thing                          Moves (once, in view)
//   Results       4 of 6  Component   the T² against l sheet, from the model  points land, the line draws, g rolls
//   Voice         2 of 6  Component   one coach line and its level meter     the meter fills as the line is said
//   What if       4 of 6  Diagram     move the object, the rays and the image follow       the visitor's slider
//   Fix           2 of 6  Component   pick a cause, the lab's own verdict answers          the visitor's choice
//   Snapshots     3 of 6  Object      a stack of exported figures            the newest drops onto the stack
//   Sheet         3 of 6  Object      three lines of a revision sheet, on paper            nothing
//   Offline       whole   Statement   the real connection, in a status chip  changes when the connection does
//
// No window chrome anywhere (the coach demo above has the one window). Each picture is its own
// Stage; the copy is page text. Every number is the physics' (the graph, the image), and the
// question and the sheet are the lab's own.

function Copy({ title, about }: { title: string; about: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="m-0 text-[22px] font-semibold leading-[1.33] min-[901px]:text-2xl">{title}</h3>
      <p className="m-0 text-[var(--pa-text-soft)]">{about}</p>
    </div>
  );
}

const tile =
  "flex min-w-0 flex-col gap-4 overflow-hidden border border-[var(--pa-line)] bg-[var(--pa-ink-850)] p-[var(--pa-tile)] [--pa-tile:20px] min-[901px]:gap-5 min-[901px]:[--pa-tile:28px]";
/** Half the row: the words, and the picture beside them. */
const half =
  "min-[901px]:col-span-3 min-[901px]:grid min-[901px]:min-h-[270px] min-[901px]:grid-cols-[minmax(0,1fr)_300px] min-[901px]:items-center min-[901px]:gap-6 min-[901px]:py-0";

/**
 * T = 2π√(l ⁄ g) set as it is written by hand: the root's roof runs over the whole fraction. A line
 * of type cannot draw that, so the root is a line and the fraction is stacked.
 */
function PeriodFormula({ label }: { label: string }) {
  return (
    <span role="math" aria-label={label} className="pa-formula">
      <span aria-hidden="true">T = 2π</span>
      <svg viewBox="0 0 14 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M1 24l3-2 4 17L14 .7" />
      </svg>
      <span className="pa-formula-root" aria-hidden="true">
        <span>l</span>
        <span>g</span>
      </span>
    </span>
  );
}

/**
 * "Everything you need for the experiment, in one tab" (Main.dc.html, the features grid), as
 * stageshow product shots of the lab's own pieces.
 */
export function Bento({ data }: { data: BentoData }) {
  const [colour, setColour] = useState(true);
  const { slope, g } = data.graph;
  const segment = (on: boolean) =>
    `px-3 py-1.5 text-sm font-medium max-[1023px]:min-h-11 max-[1023px]:min-w-14 ${on ? "bg-[var(--pa-text)] text-[var(--pa-ink-950)]" : "bg-transparent text-[var(--pa-text-soft)]"} focus-visible:outline-2 focus-visible:outline-offset-[2px] focus-visible:outline-[var(--pa-accent)]`;

  return (
    <div className="grid grid-cols-1 gap-3 min-[901px]:grid-cols-6 min-[901px]:gap-4">
      <section id="research" className={`${tile} min-[901px]:col-span-4 pb-0`}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="max-w-[30em]">
            <Copy title={t("landing.bento.results")} about={t("landing.bento.results.about")} />
          </div>
          <div className="flex flex-col items-start gap-2">
            <div
              role="group"
              aria-label={t("landing.bento.colours")}
              className="inline-flex border border-[var(--pa-line-strong)]"
            >
              <button
                type="button"
                aria-pressed={colour}
                onClick={() => setColour(true)}
                className={segment(colour)}
              >
                {t("landing.bento.colour")}
              </button>
              <button
                type="button"
                aria-pressed={!colour}
                onClick={() => setColour(false)}
                className={segment(!colour)}
              >
                {t("landing.bento.mono")}
              </button>
            </div>
            <span className="font-mono text-xs text-[var(--pa-text-muted)]">
              PNG · SVG · PDF · CSV · XLSX
            </span>
          </div>
        </div>
        <div
          role="img"
          aria-label={t("landing.bento.results.graph", {
            colour: t(colour ? "landing.bento.colour" : "landing.bento.mono"),
            slope: slope.toFixed(2),
            g: g.toFixed(2),
          })}
          className="-mx-[var(--pa-tile)] mt-auto"
        >
          <Near className="aspect-[760/250]">
            <ResultsPicture data={data} colour={colour} />
          </Near>
        </div>
      </section>

      <section className={`${tile} min-[901px]:col-span-2 pb-0`}>
        <Copy title={t("landing.bento.voice")} about={t("landing.bento.voice.about")} />
        <div className="-mx-[var(--pa-tile)] mt-auto" aria-hidden="true">
          <Near className="mx-auto aspect-[380/170] max-w-[380px] min-[901px]:aspect-[380/236] min-[901px]:max-w-none">
            <VoicePicture />
          </Near>
        </div>
      </section>

      <section id="what-if" className={`${tile} min-[901px]:col-span-4`}>
        <Copy title={t("landing.whatIf.title")} about={t("landing.whatIf.about")} />
        <WhatIfTile />
      </section>

      <section className={`${tile} min-[901px]:col-span-2`}>
        <Copy title={t("landing.fix.title")} about={t("landing.fix.about")} />
        <FixTile question={data.fix} />
      </section>

      <section className={`${tile} ${half} pb-0`}>
        <Copy title={t("landing.bento.snapshots")} about={t("landing.bento.snapshots.about")} />
        <div
          className="-mx-[var(--pa-tile)] mt-auto min-[901px]:ml-0 min-[901px]:self-end"
          aria-hidden="true"
        >
          <Near className="mx-auto aspect-[300/220] max-w-[250px] min-[901px]:max-w-[300px]">
            <SnapsPicture />
          </Near>
        </div>
      </section>

      <section className={`${tile} ${half} pb-0`}>
        <Copy title={t("landing.bento.sheet")} about={t("landing.bento.sheet.about")} />
        <dl className="pa-sheet">
          {data.sheet.map((line) => (
            <div key={line.title}>
              <dt>{line.title}</dt>
              <dd>{line.formula ? <PeriodFormula label={line.text} /> : line.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        className={`${tile} min-[901px]:col-span-full min-[901px]:flex-row min-[901px]:items-center min-[901px]:justify-between min-[901px]:py-6`}
      >
        <Copy title={t("landing.bento.offline")} about={t("landing.bento.offline.about")} />
        <Connection />
      </section>
    </div>
  );
}

/** The real connection, in the lab's own status words. */
function Connection() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return (
    <p role="status" data-online={online} className="m-0 flex flex-col gap-2">
      <span className="flex items-center gap-3 font-display text-[32px] font-extrabold min-[901px]:text-[40px] leading-none tracking-[-0.03em]">
        <span
          aria-hidden="true"
          className="size-3 shrink-0"
          style={{ background: online ? "var(--pa-topic-measurement)" : "var(--pa-warn)" }}
        />
        {t(online ? "landing.bento.online.short" : "landing.bento.offline.short")}
      </span>
      <span className="text-[13px] text-[var(--pa-text-muted)]">
        {t(online ? "landing.bento.online" : "landing.bento.offlineNow")}
      </span>
    </p>
  );
}
