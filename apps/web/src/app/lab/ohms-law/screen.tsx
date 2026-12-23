"use client";

import { runRules } from "@pa/analysis";
import { coachIsOn, replay, STEPS } from "@pa/engine";
import {
  asOhmsLawReading,
  type BenchCommand,
  benchProjection,
  checkLead,
  CORRECT_LEADS,
  decideBench,
  decideSequence,
  keyIntervalsAt,
  type Lead,
  leadFinding,
  meterReadings,
  netsOf,
  nextLead,
  nextOhmsLawPlace,
  OHMS_LAW_PLOT,
  OHMS_LAW_READING_PLAN,
  OHMS_LAW_SECOND_SET,
  ohmsLaw,
  type OhmsLawReading,
  polarisationAt,
  PROCEDURE_RULES,
  readingData,
  recorded,
  rightLeadFor,
  type Terminal,
  TERMINALS,
  WIRING_RULES,
  wrongLeadsOf,
  wrongTerminals,
} from "@pa/experiments";
import { liveReadings } from "@pa/experiments/live-tiles";
import { OHMS_LAW_LIVE } from "@pa/experiments/live-tiles-ohms-law";
import { createRng, METRE_RULE } from "@pa/instruments";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
// The Ohm's law copy is kept apart from the shared messages; this lab registers it.
import "@pa/i18n/ohms-law";
import { cn, LogoLoader } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { useEffect, useMemo, useState } from "react";

import { Stage } from "../stage";
import {
  BenchNote,
  BenchNotes,
  Explanation,
  GuideTitle,
  KeepsPlace,
  NextNote,
  OpenDesk,
  ReadingsSoFar,
  ReportGuide,
  ShelfGuide,
  Tips,
  WarnCard,
} from "../guide-parts";
import { LabFrame, spokenStepFor } from "../lab-frame";
import { benchOnScreen } from "../lab-steps";
import { CheckItem } from "../parts";
import { lazyPanel } from "../lazy-panels";
import { OhmsLawDiagram } from "./diagram";
import { LETTERS, OHMS_LAW_APPARATUS, ohmsShelfState, partName } from "./shelf-state";
import { levelsOf, useLab } from "../use-lab";
import { useEventClock } from "../use-event-clock";
import type { OhmsLawWorkProps } from "./work";
import { introductionOf } from "../introduction/use-introduction";

/** Right and wrong on the bench, Tricky steps and step times (GoodBadLabels board): loaded after the bench. */
const loadIntroduction = introductionOf("ohms-law", () => import("../introduction/ohms-law"));
const loadNotes = () => import("../notes/ohms-law");
const loadPaper = () => import("../exam/papers/ohms-law");
const loadBenchLabels = () =>
  import("@pa/experiments/bench-labels-ohms-law").then((m) => m.OHMS_LAW_LABELS);

// The bench, the part cards and the shelf carry the Anatomy art: each loads the first time a step
// shows it, so the first screen stays inside the lab's JavaScript budget.
const BenchStage = lazyPanel(() => import("./bench").then((m) => m.OhmsLawBenchStage), "bench");
const MeterDials = lazyPanel(() => import("./bench").then((m) => m.MeterDials), false);
// The meter-reading drill, before the first reading only.
const Drill = lazyPanel(() => import("./drill").then((m) => m.OhmsLawDrill));
const Shelf = lazyPanel(() => import("./shelf").then((m) => m.OhmsLawShelf));
// The table, graph and analysis, from Tabulate on.
const Work = lazyPanel(() => import("./work").then((m) => m.OhmsLawWork));
const WorkFinish = lazyPanel(() => import("./work").then((m) => m.OhmsLawWorkFinish), false);
// The jockey's precise control is needed from Measure on.
const PreciseControl = lazyPanel(
  () => import("../precise-control").then((m) => m.PreciseControl),
  false,
);

const E = ohmsLaw;
const sameLead = (l: Lead, m: Lead) =>
  (l[0] === m[0] && l[1] === m[1]) || (l[0] === m[1] && l[1] === m[0]);
/** Each meter's two leads swapped over: the fix for a meter joined backwards. */
const swapEnds =
  (meter: "A" | "V") =>
  (t: Terminal): Terminal =>
    t === `${meter}+`
      ? (`${meter}-` as Terminal)
      : t === `${meter}-`
        ? (`${meter}+` as Terminal)
        : t;
const P = "experiments.ohms-law";
const terminalName = (x: Terminal) => t(`${P}.terminals.${x}` as MessageKey);
const leadKey = (l: Lead) => `${l[0]}~${l[1]}`;

/**
 * The Ohm's law lab (the approved board "Ohm's law: wiring and measuring"): the same lab as the
 * pendulum's, with the circuit bench, the shared table builder and graph sheet, and the
 * experiment's own analysis (E where the line meets the V axis, r from the slope). The report,
 * print sheets and exam come in the next pull request.
 */
export function OhmsLawScreen() {
  const lab = useLab(E.id, OHMS_LAW_PLOT, ["ohms-law-wrong-lead"]);
  const { handle, refusal, setAdvice, setStatus, consult, finishStep } = lab;
  const [from, setFrom] = useState<Terminal>();
  const [demo, setDemo] = useState<Lead>();
  const [over, setOver] = useState(40);
  const [now, setNow] = useState(() => Date.now());
  // Pause and speed: the cell polarises and the needles move on the bench clock, kept in the attempt.
  const clock = useEventClock(handle);

  const bench = useMemo(
    () => (handle ? replay(benchProjection, handle.attempt, clock.events) : undefined),
    [handle, clock.events],
  );

  // While the key is closed the bench changes with time: the cell polarises and the timer runs.
  const keyClosed = bench?.keyClosed ?? false;
  // Only while the bench is on screen, whatever the key was left at.
  const ticking = keyClosed && benchOnScreen(handle?.state.step);
  useEffect(() => {
    if (!ticking) return;
    // Often enough for the needles' small flicker (real-lab feel), not so often it costs much.
    const id = setInterval(() => setNow(Date.now()), 160);
    return () => clearInterval(id);
  }, [ticking, handle]);

  if (!handle || !bench) {
    return <LogoLoader of={E.id} fullScreen label={t("lab.loading")} />;
  }

  const state = handle.state;
  const world = bench.world;

  const act = (command: BenchCommand) =>
    lab.act(command, decideBench(bench, command), (reason) =>
      hasMessage(`lab.ohmsLaw.unsafe.${reason}`)
        ? t(`lab.ohmsLaw.unsafe.${reason}` as MessageKey)
        : t(`lab.ohmsLaw.refused.${reason}` as MessageKey),
    );
  /** Several actions as one (the coach's fixes, reset): each decided after the ones before it. */
  const actAll = (commands: BenchCommand[]) =>
    lab.actAll(
      decideSequence(bench, commands, clock.toBench(Date.now())).events,
      commands.some((c) => c.type.endsWith("key")) ? "plug" : "screw",
    );

  // Wiring: choose a terminal, then another; or drag from one to another. Each lead is judged the
  // moment it is joined: a wrong one is marked on the bench at once, with its reason.
  const join = async (a: Terminal, b: Terminal) => {
    setFrom(undefined);
    if (a === b) return;
    if (!(await act({ type: "connect", from: a, to: b }))) return;
    setDemo(undefined);
    setStatus(t(`${P}.build.connected`, { from: terminalName(a), to: terminalName(b) }));
    const mistake = checkLead([a, b]);
    if (mistake) await consult([leadFinding([a, b], mistake)]);
    else setAdvice((now) => now.filter((x) => x.finding.rule !== "ohms-law-wrong-lead"));
  };
  const choose = (x: Terminal) => {
    if (!from) setFrom(x);
    else void join(from, x);
  };
  /** Take every wrong lead off the bench. */
  const takeOffWrong = async () => {
    await actAll(
      wrongLeadsOf(bench.leads).map(([from, to]) => ({ type: "disconnect" as const, from, to })),
    );
    setAdvice([]);
  };
  /** "Fix it for me": the wrong leads off and the next right lead joined, for the student. */
  const fixWiring = async () => {
    const wrongNow = wrongLeadsOf(bench.leads);
    const right = bench.leads.filter((l) => !wrongNow.some((m) => sameLead(l, m)));
    const l = wrongNow[0] ? rightLeadFor(wrongNow[0], right) : nextLead(right);
    await actAll([
      ...wrongNow.map(([from, to]) => ({ type: "disconnect" as const, from, to })),
      ...(l ? [{ type: "connect" as const, from: l[0], to: l[1] }] : []),
    ]);
    setAdvice([]);
    setDemo(undefined);
    if (l)
      setStatus(t(`${P}.coach.fixedLead`, { from: terminalName(l[0]), to: terminalName(l[1]) }));
  };
  /** "Fix it for me" on a meter joined backwards: open the key, swap its two leads. */
  const swapMeter = async (meter: "A" | "V") => {
    const touching = bench.leads.filter(
      (l) => l.includes(`${meter}+` as Terminal) || l.includes(`${meter}-` as Terminal),
    );
    // With the key open first, so no lead joined on the way can short the cells.
    await actAll([
      ...(bench.keyClosed ? [{ type: "open-key" as const }] : []),
      ...touching.map(([from, to]) => ({ type: "disconnect" as const, from, to })),
      ...touching.map(([from, to]) => ({
        type: "connect" as const,
        from: swapEnds(meter)(from),
        to: swapEnds(meter)(to),
      })),
    ]);
    setAdvice([]);
    setStatus(
      t(`${P}.coach.fixedMeter`, {
        instrument: t(`${P}.coach.meterBackwards.${meter === "A" ? "ammeter" : "voltmeter"}`),
      }),
    );
  };

  const building = state.step === "build";
  const measuring = state.step === "measure";
  // While wiring, the lifted jockey is parked near Q, clear of every terminal's button.
  const parked = building && bench.jockey === undefined ? 0.92 : over / 100;
  const jockey = {
    at: (bench.jockey ?? parked) * world.wireLength,
    pressed: bench.jockey !== undefined,
  };
  // With the key open nothing ticks: the bench is as it was at its last change.
  const at = keyClosed ? Math.max(clock.toBench(now), bench.lastAt) : bench.lastAt;
  const live = { ...bench, polarisation: polarisationAt(bench, at) };
  // The needles flicker a little while current flows, as a real meter's do (the noise is the
  // instrument's own, packages/instruments).
  const meters = meterReadings(world, live, {
    rng: createRng((handle.attempt.seed ^ Math.floor(at / 160)) >>> 0),
  });
  const amps = meters ? recorded(meters.ammeter, world.ammeter) : 0;
  const volts = meters ? recorded(meters.voltmeter, world.voltmeter) : 0;
  const net = netsOf(bench.leads);
  const done = (l: Lead) => net(l[0]) === net(l[1]);
  // The set-up as the student last tried to finish it: what is wrong with it is marked.
  const wrong =
    lab.checked === JSON.stringify(bench.leads) && state.step === "build"
      ? wrongTerminals(bench.leads)
      : [];
  // The shelf comes first at Build: the parts the student picked are the ones on the bench.
  const shelf = ohmsShelfState(handle.events);
  const shelfDone =
    shelf.done || bench.leads.length > 0 || STEPS.indexOf(state.step) > STEPS.indexOf("build");
  const levels = levelsOf(state);
  const { apparatusAuto } = levels;
  const shelfLit = apparatusAuto ? OHMS_LAW_APPARATUS.find((p) => !shelf.picked.has(p)) : undefined;
  const onBench =
    state.step === "build" && !shelf.done && bench.leads.length === 0
      ? OHMS_LAW_APPARATUS.filter((p) => shelf.picked.has(p))
      : OHMS_LAW_APPARATUS;
  // The next lead: lit at Auto, or when the coach is asked to show it.
  const upNext = nextLead(bench.leads);
  const guideLead = demo ?? (building && apparatusAuto ? upNext : undefined);
  const shown = from ? undefined : guideLead;
  // The terminal to press next: the lead's first end, then, once it is chosen, the other.
  const cueTerminal = guideLead
    ? !from
      ? guideLead[0]
      : from === guideLead[0]
        ? guideLead[1]
        : from === guideLead[1]
          ? guideLead[0]
          : undefined
    : undefined;
  const wrongNow = wrongLeadsOf(bench.leads);
  const lit: Terminal[] = from ? TERMINALS.filter((x) => x !== from) : shown ? [...shown] : wrong;
  const keySeconds = Math.round(
    keyIntervalsAt(bench, at).reduce(
      (n, k, i, all) => (i === all.length - 1 && keyClosed ? k.to - k.from : n),
      0,
    ),
  );
  const procedure = runRules(PROCEDURE_RULES, {
    world,
    keyIntervals: keyIntervalsAt(bench, at),
    scrapes: bench.scrapes,
  });
  const wiringFindings = runRules(WIRING_RULES, { leads: bench.leads });
  // A meter joined backwards: its needle kicks against the stop below zero. Safe, and the coach
  // says why and how to put it right.
  const backwards = (["ammeter", "voltmeter"] as const).filter(
    (m) => coachIsOn(state) && keyClosed && meters?.[m].pinned === "low",
  );

  const finishBuilding = () => lab.finishChecked(wiringFindings, JSON.stringify(bench.leads));

  const readings = state.readings
    .map(asOhmsLawReading)
    .filter((r): r is OhmsLawReading => r !== undefined);
  const showDrill = lab.drillDue(readings);
  // Guided measuring: the coach names the next reading, and the button for the next action is lit.
  const place = nextOhmsLawPlace(readings.map((r) => r.pj));
  const plan = place === undefined ? undefined : OHMS_LAW_READING_PLAN[place];
  const secondSet = place !== undefined && place >= OHMS_LAW_SECOND_SET;
  const target = plan === "none" ? undefined : plan;
  const atTarget =
    plan === "none"
      ? bench.jockey === undefined
      : bench.jockey !== undefined && Math.abs(bench.jockey - plan!) < 0.0005;
  const nextAction: "lift" | "goto" | "press" | "close" | "take" | "open" | undefined =
    plan === undefined
      ? keyClosed
        ? "open"
        : undefined
      : atTarget
        ? keyClosed
          ? "take"
          : "close"
        : keyClosed
          ? "open"
          : bench.jockey !== undefined
            ? "lift"
            : target !== undefined && Math.abs(over / 100 - target) > 0.0005
              ? "goto"
              : "press";
  const guide = measuring && levels.measureAuto;
  const cue = (a: typeof nextAction) =>
    guide && nextAction === a
      ? { "aria-current": "step" as const, className: "ring-2 ring-primary" }
      : {};
  const readingText = (r: OhmsLawReading) =>
    t(`${P}.measure.reading`, {
      position: r.pj === 0 ? t(`${P}.measure.noContact`) : `${(r.pj * 100).toFixed(1)} cm`,
      current: r.current.toFixed(2),
      voltage: r.voltage.toFixed(2),
    });

  const panel = state.step === "tabulate" || state.step === "plot" || state.step === "analyse";

  // The header's reset: in Build, take every lead off; later, open the key and lift the jockey.
  const playback = {
    tools: lab.tools,
    clock: clock.controls,
    onReset: () =>
      void (async () => {
        setAdvice([]);
        setDemo(undefined);
        await actAll(
          building
            ? bench.leads.map(([from, to]) => ({ type: "disconnect" as const, from, to }))
            : [
                ...(keyClosed ? [{ type: "open-key" as const }] : []),
                ...(bench.jockey !== undefined ? [{ type: "lift-jockey" as const }] : []),
              ],
        );
      })(),
  };
  const description = t(`${P}.bench`, {
    state: t(`${P}.benchWired`, { count: bench.leads.length }),
    key: t(keyClosed ? `${P}.keyClosed` : `${P}.keyOpen`),
    jockey:
      bench.jockey === undefined
        ? t(`${P}.jockeyLifted`)
        : t(`${P}.jockeyPressed`, { pj: (bench.jockey * 100).toFixed(1) }),
    current: amps.toFixed(2),
    voltage: volts.toFixed(2),
  });

  const work: OhmsLawWorkProps = { lab, handle, levels, readings, readingText };

  const main = panel ? (
    <Work {...work} />
  ) : showDrill ? (
    <OpenDesk tour="drill">
      <Drill world={world} onDone={lab.finishDrill} />
    </OpenDesk>
  ) : building && !shelfDone ? (
    <OpenDesk tour="shelf">
      <Shelf
        picked={shelf.picked}
        wrong={shelf.wrong}
        lit={shelfLit}
        onPick={(item) => void handle.record([{ kind: "ohms-law.shelf", data: { pick: item } }])}
      />
    </OpenDesk>
  ) : (
    <Stage
      label={t(`${P}.figure`)}
      status={from ? t(`${P}.build.from`, { terminal: terminalName(from) }) : (lab.status ?? "")}
      parts={lab.labels && onBench.map((p) => [LETTERS[p], partName(p)] as const)}
      size="wide"
      closeUp={
        measuring && (
          <MeterDials
            ammeter={meters ? meters.ammeter.shown / world.ammeter.scale![1] : 0}
            voltmeter={meters ? meters.voltmeter.shown / world.voltmeter.scale![1] : 0}
            captions={{
              ammeter: t(`${P}.measure.dialAmmeter`, { least: world.ammeter.resolution }),
              voltmeter: t(`${P}.measure.dialVoltmeter`, { least: world.voltmeter.resolution }),
            }}
          />
        )
      }
    >
      <BenchStage
        figure={{
          leads: bench.leads,
          keyClosed,
          jockey,
          wireLength: world.wireLength,
          ammeter: meters ? meters.ammeter.shown / world.ammeter.scale![1] : 0,
          voltmeter: meters ? meters.voltmeter.shown / world.voltmeter.scale![1] : 0,
          lit,
          wrong: wrongNow.length ? [...new Set(wrongNow.flat())] : wrong,
          wrongLeads: wrongNow,
          ghostLeads: shown && !from && !bench.leads.some((l) => sameLead(l, shown)) ? [shown] : [],
          parts: onBench,
          ...(lab.labels
            ? { letters: Object.fromEntries(onBench.map((p) => [p, LETTERS[p]])) }
            : {}),
          label: description,
        }}
        wiring={building}
        chosen={from}
        cue={cueTerminal}
        onChoose={choose}
        onJoin={(a, b) => void join(a, b)}
        onCancel={() => setFrom(undefined)}
      />
    </Stage>
  );

  // The wiring coach speaks on the bench, beside the leads; the rest of the advice in the panel.
  const benchAdvice = building ? lab.benchAdvice : [];
  /** The coach on a wrong move, at the top of the guide, beside the bench. */
  const benchNotes = (
    <>
      {(benchAdvice.length > 0 || backwards.length > 0) && (
        <BenchNotes>
          {benchAdvice.map((a) => (
            <BenchNote
              key={a.finding.rule}
              advice={a}
              tries={lab.tries}
              shown={demo !== undefined}
              onShow={() =>
                setDemo(
                  wrongNow[0] ? rightLeadFor(wrongNow[0], bench.leads) : nextLead(bench.leads),
                )
              }
              onFix={() => void fixWiring()}
              after={
                demo && (
                  <span className="text-soft">
                    {t(`${P}.coach.next`, {
                      from: terminalName(demo[0]),
                      to: terminalName(demo[1]),
                    })}
                  </span>
                )
              }
              first={
                <Button
                  className="bg-foreground text-background hover:bg-soft"
                  onClick={() => void takeOffWrong()}
                >
                  {t(`${P}.coach.takeOff`)}
                </Button>
              }
            />
          ))}
          {backwards.map((m) => {
            const key =
              m === "ammeter"
                ? "findings.ohmsLaw.ammeterReversed"
                : "findings.ohmsLaw.voltmeterReversed";
            return (
              <WarnCard key={m} data-backwards={m} title={t(`${key}.title` as MessageKey)}>
                <span className="text-foreground">{t(`${key}.detail` as MessageKey)}</span>
                <span className="text-soft">{t(`${key}.demonstrate` as MessageKey)}</span>
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="bg-foreground text-background hover:bg-soft"
                    onClick={() => void act({ type: "open-key" })}
                  >
                    {t(`${P}.measure.openKey`)}
                  </Button>
                  <Button onClick={() => void swapMeter(m === "ammeter" ? "A" : "V")}>
                    {t("lab.coach.fixForMe")}
                  </Button>
                </div>
              </WarnCard>
            );
          })}
        </BenchNotes>
      )}
      {refusal && (
        <div
          role="alert"
          className="max-w-[520px] border border-primary bg-accent-wash px-4 py-3.5"
        >
          {refusal}
        </div>
      )}
    </>
  );

  /** The two meters, as numbers, in the guide. */
  const readout = measuring && !refusal && meters && (
    <div
      data-tour="readout"
      // Three places from the start, so closing the key adds its time without moving the meters.
      className="grid grid-cols-[7fr_7fr_5fr] items-end gap-x-3 border border-border bg-background px-4 py-3"
    >
      {(["ammeter", "voltmeter"] as const).map((m) => (
        <div key={m} className="flex flex-col self-stretch">
          {/* A needle against its stop reads nothing: the warning takes the label's own place, which
              has room for its three lines from the start. */}
          <span
            className={cn(
              "min-h-12 text-xs",
              meters[m].pinned ? "text-warn" : "text-muted-foreground",
            )}
          >
            {meters[m].pinned
              ? t(meters[m].pinned === "low" ? `${P}.measure.pinnedLow` : `${P}.measure.pinnedHigh`)
              : t(`${P}.measure.${m}`, { least: world[m].resolution })}
          </span>
          <span className="font-mono text-[26px] leading-tight font-medium whitespace-nowrap">
            {(m === "ammeter" ? amps : volts).toFixed(2)}{" "}
            <span className="text-base text-muted-foreground">{m === "ammeter" ? "A" : "V"}</span>
          </span>
        </div>
      ))}
      {keyClosed && (
        <div className="flex flex-col self-stretch">
          <span className="min-h-12 text-xs text-muted-foreground">
            {t(`${P}.measure.keyClosedFor`)}
          </span>
          <span className="font-mono text-[26px] leading-tight font-medium whitespace-nowrap text-warn">
            {keySeconds} <span className="text-base text-muted-foreground">s</span>
          </span>
        </div>
      )}
    </div>
  );

  return (
    <LabFrame
      {...lab.frame}
      introduction={loadIntroduction}
      notes={loadNotes}
      examPaper={loadPaper}
      benchLabels={loadBenchLabels}
      topic={E.topic}
      live={liveReadings(OHMS_LAW_LIVE, state.readings)}
      {...(bench.jockey === undefined ? {} : { liveSetting: bench.jockey * 100 })}
      handle={handle}
      spokenStep={spokenStepFor(P)}
      playback={playback}
      main={main}
      instructions={
        <>
          {!measuring && benchNotes}
          {building && !shelfDone && (
            <ShelfGuide
              words={P}
              picked={OHMS_LAW_APPARATUS.filter((p) => shelf.picked.has(p)).map(partName)}
              total={OHMS_LAW_APPARATUS.length}
              all={shelf.all}
              bar
              onDone={() => void handle.record([{ kind: "ohms-law.shelf", data: { done: true } }])}
            />
          )}
          {building && shelfDone && (
            <>
              <GuideTitle>{t(`${P}.build.title`)}</GuideTitle>
              <p className="text-soft">{t(`${P}.build.why`)}</p>
              <OhmsLawDiagram />
              {coachIsOn(state) && (
                <p className="font-mono text-xs text-muted-foreground">
                  {t(`${P}.build.joined`, {
                    count: CORRECT_LEADS.filter(done).length,
                    total: CORRECT_LEADS.length,
                  })}
                </p>
              )}
              <div data-tour="leads" className="flex flex-col gap-1.5">
                {CORRECT_LEADS.map((l, i) => (
                  <CheckItem key={leadKey(l)} n={i + 1} state={done(l) ? "done" : "todo"}>
                    {t(`${P}.leads.${leadKey(l)}` as MessageKey)}
                  </CheckItem>
                ))}
              </div>
              {bench.leads.length > 0 && (
                <ul className="flex flex-col gap-1">
                  {bench.leads.map((l) => (
                    <li
                      key={leadKey(l)}
                      className="flex items-center justify-between gap-2 text-sm text-muted-foreground"
                    >
                      <span>
                        {terminalName(l[0])} → {terminalName(l[1])}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={t(`${P}.build.remove`, {
                          from: terminalName(l[0]),
                          to: terminalName(l[1]),
                        })}
                        onClick={() => void act({ type: "disconnect", from: l[0], to: l[1] })}
                      >
                        {t(`${P}.build.removeShort`)}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {from && (
                <Button variant="outline" onClick={() => setFrom(undefined)}>
                  {t(`${P}.build.cancel`)}
                </Button>
              )}
              {coachIsOn(state) && wiringFindings.length === 0 && (
                <p role="status" className="text-sm text-ok">
                  {t(`${P}.check.right`)}
                </p>
              )}
              {lab.adviceCards}
            </>
          )}
          {measuring && (
            <>
              <GuideTitle>{t(`${P}.measure.title`)}</GuideTitle>
              <p className="text-soft">{t(`${P}.measure.why`)}</p>
              {coachIsOn(state) && (
                <NextNote of="reading">
                  {plan === undefined
                    ? t(`${P}.measure.next.done`)
                    : plan === "none"
                      ? t(`${P}.measure.next.${secondSet ? "againNone" : "none"}`)
                      : t(`${P}.measure.next.${secondSet ? "again" : "at"}`, {
                          pj: (plan * 100).toFixed(1),
                        })}
                </NextNote>
              )}
              {!showDrill && readout}
              <div data-tour="jockey" className="flex flex-col gap-2">
                <PreciseControl
                  label={t(`${P}.measure.position`)}
                  value={Number(
                    ((bench.jockey !== undefined ? bench.jockey : over / 100) * 100).toFixed(1),
                  )}
                  unit="cm"
                  min={0}
                  max={world.wireLength * 100}
                  leastCount={METRE_RULE.resolution}
                  fine={METRE_RULE.resolution}
                  coarse={1}
                  onChange={(cm) => {
                    // Pressed, moving it slides the jockey along the wire (and scrapes it, as it
                    // would in a real lab); lifted, it only moves over the wire.
                    if (bench.jockey !== undefined)
                      void act({ type: "slide-jockey", to: cm / 100 });
                    else setOver(cm);
                  }}
                />
                <KeepsPlace shown={target !== undefined && bench.jockey === undefined}>
                  <Button
                    variant="outline"
                    {...cue("goto")}
                    onClick={() => setOver(Number(((target ?? 0) * 100).toFixed(1)))}
                  >
                    {t(`${P}.measure.goTo`, { pj: ((target ?? 0) * 100).toFixed(1) })}
                  </Button>
                </KeepsPlace>
                <Button
                  variant="outline"
                  {...(bench.jockey !== undefined ? cue("lift") : cue("press"))}
                  onClick={() =>
                    void act(
                      bench.jockey !== undefined
                        ? { type: "lift-jockey" }
                        : { type: "press-jockey", at: over / 100 },
                    )
                  }
                >
                  {bench.jockey !== undefined ? t(`${P}.measure.lift`) : t(`${P}.measure.press`)}
                </Button>
              </div>
              <Button
                data-tour="key"
                {...(keyClosed ? cue("open") : cue("close"))}
                onClick={() => void act({ type: keyClosed ? "open-key" : "close-key" })}
              >
                {keyClosed ? t(`${P}.measure.openKey`) : t(`${P}.measure.closeKey`)}
              </Button>
              <Button
                variant="outline"
                data-tour="take"
                disabled={!keyClosed}
                {...cue("take")}
                onClick={() => void lab.recordReading(readingData(bench.jockey, amps, volts))}
              >
                {t(`${P}.measure.take`)}
              </Button>
              {/* Under the controls, not over them: a correction must not move the button being pressed. */}
              {benchNotes}
              {procedure.map((f) => lab.card(f))}
              <ReadingsSoFar
                words={P}
                columns={["pj", "i", "v"]}
                rows={readings.map((r) => ({
                  id: r.id,
                  cells: [
                    r.pj === 0 ? t(`${P}.measure.noContact`) : (r.pj * 100).toFixed(1),
                    r.current.toFixed(2),
                    r.voltage.toFixed(2),
                  ],
                }))}
              />
              <Button disabled={!readings.length} onClick={() => void finishStep(procedure)}>
                {t("lab.steps.finishMeasuring")}
              </Button>
            </>
          )}
          {panel && (
            <>
              <GuideTitle>{t(`${P}.${state.step}.title` as MessageKey)}</GuideTitle>
              <p className="text-soft">{t(`${P}.${state.step}.why` as MessageKey)}</p>
              <WorkFinish {...work} />
            </>
          )}
          {state.step === "report" && <ReportGuide id={E.id} />}

          {building && shelfDone && (
            <Button onClick={() => void finishBuilding()}>{t("lab.steps.finishBuilding")}</Button>
          )}
        </>
      }
      explanation={
        <Explanation
          words={P}
          id={E.id}
          mode={handle.attempt.mode}
          equation="V = E − I r"
          symbols={["V", "E", "I", "r"]}
        />
      }
      tips={<Tips words={P} />}
    />
  );
}
