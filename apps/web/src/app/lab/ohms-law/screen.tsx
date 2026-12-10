"use client";

import {
  fillDerived,
  fitLine,
  formatQuantity,
  formulaUnitFindings,
  GRAPH_RULES,
  parseTable,
  pointsFor,
  referenceLine,
  runRules,
  tableUncertainties,
  xIntercept,
  TABLE_RULES,
  toTableView,
  type Finding,
  type Skill,
} from "@pa/analysis";
import {
  answersProjection,
  coach,
  coachIsOn,
  helpLevelFor,
  replay,
  STEPS,
  writeAnswer,
  type Advice,
  type HelpLevel,
  type Step,
} from "@pa/engine";
import {
  asOhmsLawReading,
  benchProjection,
  OHMS_LAW_ANALYSIS_RULES,
  OHMS_LAW_INSTRUMENTS,
  OHMS_LAW_PLOT,
  OHMS_LAW_ROWS,
  OHMS_LAW_STANDARD_TABLE,
  OHMS_LAW_TEMPLATES,
  ohmsLawExpected,
  ohmsLawReadingsIntoTable,
  plotsIAgainstV,
  readingData,
  slopeOf,
  typedQuantity,
  vInterceptOf,
  type OhmsLawReading,
  checkLead,
  CORRECT_LEADS,
  decideBench,
  leadFinding,
  nextLead,
  nextOhmsLawReading,
  rightLeadFor,
  keyIntervalsAt,
  meterReadings,
  netsOf,
  ohmsLaw,
  polarisationAt,
  PROCEDURE_RULES,
  recorded,
  TERMINALS,
  WIRING_RULES,
  wrongLeadsOf,
  wrongTerminals,
  type BenchCommand,
  type Lead,
  type Terminal,
} from "@pa/experiments";
import { createRng, METRE_RULE } from "@pa/instruments";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
// The Ohm's law copy is kept apart from the shared messages; this lab registers it.
import "@pa/i18n/ohms-law";
import { LogoLoader } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { LayersIcon, TriangleAlertIcon } from "@pa/ui/icons";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { graphColumnsFor, graphView, headingFor, useGraph } from "../graph-sheet";
import { countTries, offersFix } from "../coach-tries";
import { LabFrame, spokenStepFor } from "../lab-frame";
import { CheckItem } from "../parts";
import {
  AnswerLine,
  Calculator,
  GraphPanel,
  lazyPanel,
  QuoteLine,
  TableBuilder,
} from "../lazy-panels";
import { PreciseControl } from "../precise-control";
import { OhmsLawDiagram } from "./diagram";
import { LETTERS, OHMS_LAW_APPARATUS, ohmsShelfState, partName } from "./shelf-state";
import { showUncertainty } from "../uncertainty-format";
import { useUncertainties } from "../use-uncertainties";
import { flagsFor, useTable } from "../table-builder";
import { useAttempt } from "../use-attempt";
import { useAudio } from "../use-audio";

// The bench, the part cards and the shelf carry the Anatomy art: each loads the first time a step
// shows it, so the first screen stays inside the lab's JavaScript budget.
const BenchStage = lazyPanel(() => import("./bench").then((m) => m.OhmsLawBenchStage));
const Meet = lazyPanel(() => import("./meet").then((m) => m.OhmsLawMeet));
const Shelf = lazyPanel(() => import("./shelf").then((m) => m.OhmsLawShelf));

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
const msg = (key: string, params?: Record<string, string | number>) =>
  hasMessage(key) ? t(key, params) : key;
const stepName = (s: Step) => t(`lab.steps.${s}` as MessageKey);
const terminalName = (x: Terminal) => t(`${P}.terminals.${x}` as MessageKey);
const leadKey = (l: Lead) => `${l[0]}~${l[1]}`;

/**
 * The Ohm's law lab (the approved board "Ohm's law: wiring and measuring"): the same lab as the
 * pendulum's, with the circuit bench, the shared table builder and graph sheet, and the
 * experiment's own analysis (E where the line meets the V axis, r from the slope). The report,
 * print sheets and exam come in the next pull request.
 */
export function OhmsLawScreen() {
  const handle = useAttempt(E.id);
  const [uncertain, setUncertain] = useUncertainties();
  const audio = useAudio();
  const [from, setFrom] = useState<Terminal>();
  const [tries, setTries] = useState<Record<string, number>>({});
  const [demo, setDemo] = useState<Lead>();
  const [labels, setLabels] = useState(true);
  const [status, setStatus] = useState<string>();
  const [refusal, setRefusal] = useState<string>();
  const [advice, setAdvice] = useState<Advice[]>([]);
  const [checked, setChecked] = useState<string>();
  const [over, setOver] = useState(40);
  const [now, setNow] = useState(() => Date.now());

  const bench = useMemo(
    () => (handle ? replay(benchProjection, handle.attempt, handle.events) : undefined),
    [handle],
  );
  const prediction = useMemo(() => {
    const e = handle?.events.findLast((x) => x.kind === "ohms-law.predict");
    const choice = (e?.data as { choice?: string } | null)?.choice;
    return choice === "rise" || choice === "fall" || choice === "same" ? choice : undefined;
  }, [handle]);

  const results = useTable(handle);
  const plot = useGraph(handle);
  const answers = useMemo(
    () => (handle ? replay(answersProjection, handle.attempt, handle.events) : {}),
    [handle],
  );

  // While the key is closed the bench changes with time: the cell polarises and the timer runs.
  const keyClosed = bench?.keyClosed ?? false;
  useEffect(() => {
    if (!keyClosed) return;
    // Often enough for the needles' small flicker (real-lab feel), not so often it costs much.
    const id = setInterval(() => setNow(Date.now()), 160);
    return () => clearInterval(id);
  }, [keyClosed, handle]);

  const tools = useMemo(
    () => (
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("lab.playback.labels")}
        aria-pressed={labels}
        onClick={() => setLabels((v) => !v)}
      >
        <LayersIcon />
      </Button>
    ),
    [labels],
  );
  const consult = useCallback(
    async (findings: Finding[]) => {
      if (!handle) return;
      // A mistake on the bench is marked at once, with its reason (liveFloor "hint").
      const out = coach(handle.state, findings, "live", { liveFloor: "hint" });
      await handle.record(out.events);
      if (out.advice.length) {
        setAdvice(out.advice);
        setTries((now) =>
          countTries(
            now,
            out.advice.map((a) => a.finding.rule),
          ),
        );
      }
    },
    [handle],
  );

  if (!handle || !bench) {
    return <LogoLoader fullScreen label={t("lab.loading")} />;
  }

  const state = handle.state;
  const stepIndex = STEPS.indexOf(state.step);
  const next = STEPS[stepIndex + 1];
  const world = bench.world;

  const act = async (command: BenchCommand) => {
    const d = decideBench(bench, command);
    if (!d.ok) {
      setRefusal(
        hasMessage(`lab.ohmsLaw.unsafe.${d.reason}`)
          ? t(`lab.ohmsLaw.unsafe.${d.reason}` as MessageKey)
          : t(`lab.ohmsLaw.refused.${d.reason}` as MessageKey),
      );
      return false;
    }
    setRefusal(undefined);
    await handle.record(d.events);
    return true;
  };
  const finishStep = async () => {
    await handle.dispatch({ type: "complete-step" });
    if (next) await handle.dispatch({ type: "go-to-step", step: next });
    setAdvice([]);
    setRefusal(undefined);
  };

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
    for (const l of wrongLeadsOf(bench.leads))
      await act({ type: "disconnect", from: l[0], to: l[1] });
    setAdvice([]);
  };
  /** "Fix it for me": the wrong leads off and the next right lead joined, for the student. */
  const fixWiring = async () => {
    const wrongNow = wrongLeadsOf(bench.leads);
    for (const l of wrongNow) await act({ type: "disconnect", from: l[0], to: l[1] });
    const right = bench.leads.filter((l) => !wrongNow.some((m) => sameLead(l, m)));
    const l = wrongNow[0] ? rightLeadFor(wrongNow[0], right) : nextLead(right);
    if (l) await act({ type: "connect", from: l[0], to: l[1] });
    setAdvice([]);
    setDemo(undefined);
    if (l)
      setStatus(t(`${P}.coach.fixedLead`, { from: terminalName(l[0]), to: terminalName(l[1]) }));
  };
  /** "Fix it for me" on a meter joined backwards: open the key, swap its two leads. */
  const swapMeter = async (meter: "A" | "V") => {
    if (bench.keyClosed) await act({ type: "open-key" });
    const touching = bench.leads.filter(
      (l) => l.includes(`${meter}+` as Terminal) || l.includes(`${meter}-` as Terminal),
    );
    for (const l of touching) await act({ type: "disconnect", from: l[0], to: l[1] });
    for (const l of touching)
      await act({ type: "connect", from: swapEnds(meter)(l[0]), to: swapEnds(meter)(l[1]) });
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
  const at = keyClosed ? Math.max(now, bench.lastAt) : bench.lastAt;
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
  const wrong = state.step === "check" ? wrongTerminals(bench.leads) : [];
  // The shelf comes first at Build: the parts the student picked are the ones on the bench.
  const shelf = ohmsShelfState(handle.events);
  const shelfDone =
    shelf.done || bench.leads.length > 0 || STEPS.indexOf(state.step) > STEPS.indexOf("build");
  const apparatusAuto = coachIsOn(state) && helpLevelFor(state, "apparatus") === "auto";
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
    (m) => keyClosed && meters?.[m].pinned === "low",
  );

  const finishBuilding = async () => {
    const signature = JSON.stringify(bench.leads);
    if (wiringFindings.length && checked !== signature) {
      setChecked(signature);
      const out = coach(handle.state, wiringFindings, "step-exit");
      await handle.record(out.events);
      setAdvice(out.advice);
      if (out.advice.length) return;
    }
    await finishStep();
  };

  // Help levels per skill, as in the pendulum lab (master plan, "Assist levels").
  const levelFor = (skill: Skill): HelpLevel =>
    coachIsOn(state) ? helpLevelFor(state, skill) : "on-my-own";
  const tableAssist = levelFor("tabulation") === "auto";
  const tableMarks = levelFor("tabulation") !== "on-my-own";
  const graphAssist = levelFor("graph") === "auto";
  const graphMarks = levelFor("graph") !== "on-my-own";
  const analysisAssist = levelFor("analysis") === "auto";
  const analysisMarks = levelFor("analysis") !== "on-my-own";

  const readings = state.readings
    .map(asOhmsLawReading)
    .filter((r): r is OhmsLawReading => r !== undefined);
  // Guided measuring: the coach names the next reading, and the button for the next action is lit.
  const plan = nextOhmsLawReading(readings.map((r) => r.pj));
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
  const guide = measuring && coachIsOn(state) && helpLevelFor(state, "measurement") === "auto";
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

  // The table (step 6).
  const table = results.table;
  const shownTable = tableAssist ? fillDerived(table) : table;
  const tableFindings = table.layout
    ? [
        ...runRules(TABLE_RULES, {
          table: parseTable(toTableView(shownTable)),
          plot: OHMS_LAW_PLOT,
          // The range the student chooses is PJ's, which the question sets; V follows from it.
          spread: "PJ",
        }),
        ...formulaUnitFindings(table),
      ]
    : [];
  const tableFlags = flagsFor(
    tableMarks
      ? tableFindings.filter((f) => f.severity !== "good")
      : advice.map((a) => a.finding).filter((f) => f.skill === "tabulation"),
  );
  const fillReadings = () => {
    const current = results.now();
    const newRowId = () => `row-${globalThis.crypto.randomUUID().slice(0, 8)}`;
    const cells = ohmsLawReadingsIntoTable(current, readings, newRowId);
    const newRows = [...new Set(cells.map((c) => c.row))].filter(
      (id) => !current.rows.some((r) => r.id === id),
    );
    void results.run([
      ...newRows.map((id) => ({ type: "add-row" as const, id })),
      ...cells.map((c) => ({ type: "set-cell" as const, ...c })),
    ]);
  };
  const keepWorkedCells = () =>
    results.run(
      shownTable.rows.flatMap((row) => {
        const typed = table.rows.find((r) => r.id === row.id)?.cells ?? {};
        return table.columns
          .filter((c) => c.role === "mean" || c.role === "derived")
          .filter((c) => (row.cells[c.id] ?? "") !== (typed[c.id] ?? ""))
          .map((c) => ({
            type: "set-cell" as const,
            row: row.id,
            column: c.id,
            value: row.cells[c.id] ?? "",
          }));
      }),
    );

  // The graph (step 7): I against V by default, or any two columns the student picks.
  const numericColumns = table.columns.filter((c) => c.role !== "notes");
  const graphColumns = graphColumnsFor(plot.graph, table.columns, OHMS_LAW_PLOT);
  const columnFor = (id: string) => table.columns.find((c) => c.id === id);
  const symbols = {
    x: columnFor(graphColumns.x)?.symbol ?? graphColumns.x,
    y: columnFor(graphColumns.y)?.symbol ?? graphColumns.y,
  };
  const graphData = pointsFor(shownTable, graphColumns.x, graphColumns.y);
  const graphShown = graphView(plot.graph, graphData, graphColumns, graphAssist, true);

  // The uncertainty layer (docs/content/uncertainty-brief.md): each cell's uncertainty, error bars
  // on I against V, and E and r from the least-squares line with theirs: E's where the line meets
  // the V axis, r's the same percentage as the slope's.
  const uncertainties = uncertain ? tableUncertainties(fillDerived(table)) : undefined;
  const bars = uncertainties
    ? new Map(
        [...uncertainties].map(([row, u]) => [
          row,
          { dx: u[graphColumns.x] ?? 0, dy: u[graphColumns.y] ?? 0 },
        ]),
      )
    : undefined;
  const lineUncertainty = (() => {
    if (!uncertain || graphData.length < 3 || new Set(graphData.map((p) => p.x)).size < 2)
      return undefined;
    const f = fitLine(graphData);
    if (!(f.slope < 0)) return undefined;
    const e = xIntercept(f);
    const r = -1 / f.slope;
    const rPercent = (100 * f.slopeError) / Math.abs(f.slope);
    return {
      slope: f.slopeError,
      E: { worked: e.error, percent: (100 * e.error) / Math.abs(e.value) },
      r: { worked: (r * rPercent) / 100, percent: rPercent },
    };
  })();
  // Where the line meets the V axis: the student's line, or the best fit before they draw one.
  const reachLine = graphShown.line ?? referenceLine(graphData)?.line;
  const intercept = reachLine && plotsIAgainstV(graphColumns) ? vInterceptOf(reachLine) : undefined;
  const graphFindings =
    graphData.length >= 2
      ? runRules(GRAPH_RULES, {
          sheet: graphShown.sheet,
          symbols,
          data: graphData,
          plotted: graphShown.plotted,
          line: graphShown.line,
          triangle: graphShown.triangle,
          // Both axes start from zero, and the line runs on to meet the V axis at E.
          reach: { x: [0, ...(intercept === undefined ? [] : [intercept])], y: [0] },
        })
      : [];
  const graphPart = (rule: string) =>
    rule === "graph-scale-small" || rule === "graph-off-sheet"
      ? "scale"
      : rule.startsWith("graph-line")
        ? "line"
        : rule.startsWith("graph-triangle")
          ? "triangle"
          : "points";
  const partFindings = { scale: [], points: [], line: [], triangle: [] } as Record<
    "scale" | "points" | "line" | "triangle",
    Finding[]
  >;
  for (const f of graphFindings) partFindings[graphPart(f.rule)].push(f);
  const graphFlagged = new Set(
    (graphMarks ? graphFindings : advice.map((a) => a.finding).filter((f) => f.skill === "graph"))
      .filter((f) => f.rule === "graph-misplotted" || f.rule === "graph-off-sheet")
      .flatMap((f) => f.rows ?? []),
  );

  // The analysis (step 8): the slope from the triangle, E where the line meets the V axis, and r.
  const graphUnits = {
    x: columnFor(graphColumns.x)?.unit ?? "",
    y: columnFor(graphColumns.y)?.unit ?? "",
  };
  const expected = ohmsLawExpected(
    graphShown.triangle,
    graphShown.line,
    graphColumns,
    graphUnits,
    answers,
  );
  const analysisFindings = runRules(OHMS_LAW_ANALYSIS_RULES, { answers, expected });
  const slope = graphShown.triangle && slopeOf(graphShown.triangle, graphUnits);
  const slopeUsed = slope && (typedQuantity(answers.slope, slope.slope) ?? slope.slope);
  const analysisFlags = (id: string) =>
    analysisMarks ? analysisFindings.filter((f) => f.column === id) : [];
  const write = (id: string) => (a: { value: string; unit: string }) => {
    const e = writeAnswer(answers, id, a);
    if (e) void handle.record([e]);
  };

  /** Finish a step, first letting the coach act once on what the step's checks found. */
  const finishChecked = async (findings: readonly Finding[], signature: string) => {
    const real = findings.filter((f) => f.severity !== "good");
    if (real.length && checked !== signature) {
      setChecked(signature);
      const out = coach(handle.state, real, "step-exit");
      await handle.record(out.events);
      setAdvice(out.advice);
      if (out.advice.length) return false;
    }
    await finishStep();
    return true;
  };
  const finishPanelStep = async () => {
    if (state.step === "tabulate") {
      // At Auto the worked-out cells were filled in for the student; finishing writes them in.
      if (tableAssist) await keepWorkedCells();
      await finishChecked(tableFindings, `table:${JSON.stringify(shownTable)}`);
    } else if (state.step === "plot") {
      await finishChecked(graphFindings, `graph:${JSON.stringify(plot.graph)}`);
    } else {
      await finishChecked(analysisFindings, `analysis:${JSON.stringify(answers)}`);
    }
  };
  const takeReading = async () => {
    // Recorded at Measure with a fresh id, so the step machine has no reason to refuse it.
    await handle.dispatch({
      type: "record-reading",
      id: `reading-${globalThis.crypto.randomUUID().slice(0, 8)}`,
      data: readingData(bench.jockey, amps, volts),
    });
  };
  const panel = state.step === "tabulate" || state.step === "plot" || state.step === "analyse";

  // The header's reset: in Build, take every lead off; later, open the key and lift the jockey.
  const playback = {
    tools,
    onReset: () =>
      void (async () => {
        setAdvice([]);
        setDemo(undefined);
        if (building)
          for (const l of bench.leads) await act({ type: "disconnect", from: l[0], to: l[1] });
        else {
          if (keyClosed) await act({ type: "open-key" });
          if (bench.jockey !== undefined) await act({ type: "lift-jockey" });
        }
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

  // A finding about a row says which one, by its number in the table as the student sees it.
  const rowOf = (f: { rows?: readonly string[] }) => {
    const i = results.table.rows.findIndex((r) => r.id === f.rows?.[0]);
    return i >= 0 ? i + 1 : "";
  };
  const findingCard = (
    f: { key: string; params?: Record<string, string | number>; rows?: readonly string[] },
    demonstrate = true,
  ) => (
    <div
      key={f.key}
      role="status"
      className="flex flex-col gap-2.5 border border-warn bg-warn-wash p-3.5"
    >
      <span className="flex items-center gap-2 font-semibold text-warn">
        <TriangleAlertIcon className="size-4" aria-hidden />
        {msg(`${f.key}.title`, { ...f.params, row: rowOf(f) })}
      </span>
      <span className="text-soft">{msg(`${f.key}.detail`, { ...f.params, row: rowOf(f) })}</span>
      {demonstrate && hasMessage(`${f.key}.demonstrate`) && (
        <span className="text-muted-foreground">{msg(`${f.key}.demonstrate`)}</span>
      )}
    </div>
  );

  // After findingCard, which it calls.
  const adviceCards = advice.map((a) => findingCard(a.finding, a.level === "demonstrate"));
  // The wiring coach speaks on the bench, beside the leads; the rest of the advice in the panel.
  const benchAdvice = building
    ? advice.filter((a) => a.finding.rule === "ohms-law-wrong-lead")
    : [];

  const main = panel ? (
    <section
      data-tour={state.step === "tabulate" ? "table" : state.step === "plot" ? "graph" : "analyse"}
      className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-background p-4 md:p-6"
    >
      {state.step === "tabulate" && (
        <TableBuilder
          table={table}
          shown={shownTable}
          assist={tableAssist}
          marks={tableMarks}
          flags={tableFlags}
          spec={{
            standard: OHMS_LAW_STANDARD_TABLE,
            templates: OHMS_LAW_TEMPLATES,
            defaultTemplate: "two-repeats",
            instruments: OHMS_LAW_INSTRUMENTS,
            defaultKind: "current",
            rowsNeeded: Math.max(OHMS_LAW_ROWS, new Set(readings.map((r) => r.pj)).size),
            readingsSummary: readings.length ? readings.map(readingText).join(" · ") : undefined,
          }}
          onRun={results.run}
          onFillReadings={tableAssist ? fillReadings : undefined}
          onCommit={() => undefined}
          uncertainties={uncertainties}
          below={
            advice.length > 0 ? (
              <div className="flex flex-col gap-3 px-3 pb-3">{adviceCards}</div>
            ) : null
          }
        />
      )}
      {state.step === "plot" && (
        <GraphPanel
          state={plot.graph}
          view={graphShown}
          data={graphData}
          headings={{
            x: headingFor(table.columns, graphColumns.x),
            y: headingFor(table.columns, graphColumns.y),
          }}
          numericColumns={numericColumns}
          flaggedRows={graphFlagged}
          partFindings={partFindings}
          showChecks={graphMarks && !graphAssist}
          onRun={plot.run}
          latest={plot.now}
          bars={bars}
          below={
            advice.length > 0 ? <div className="flex flex-col gap-3">{adviceCards}</div> : null
          }
        />
      )}
      {state.step === "analyse" && (
        <section aria-label={t("lab.analyse.label")} className="flex w-full min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-3 border border-border bg-surface p-4">
            <h2 className="text-sm text-muted-foreground">{t("lab.analyse.label")}</h2>
            {!graphShown.triangle || !slope ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-soft">{t("lab.analyse.needTriangle")}</p>
                <Button
                  variant="outline"
                  onClick={() => void handle.dispatch({ type: "go-to-step", step: "plot" })}
                >
                  {t("lab.analyse.backToPlot")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 font-mono text-[15px]">
                <AnswerLine
                  id="slope"
                  unit={`${graphUnits.y} ${graphUnits.x}⁻¹`}
                  lead={t(`${P}.analyse.slopeLead`, {
                    rise: slope.rise.toFixed(2),
                    run: slope.run.toFixed(2),
                    yu: graphUnits.y,
                    xu: graphUnits.x,
                  })}
                  written={answers.slope}
                  expected={expected.slope}
                  assist={analysisAssist}
                  marks={analysisMarks && !analysisAssist}
                  flagged={analysisFlags("slope")}
                  onWrite={write("slope")}
                />
                {plotsIAgainstV(graphColumns) ? (
                  <>
                    <AnswerLine
                      id="E"
                      unit={graphUnits.x}
                      lead={t(`${P}.analyse.eLead`)}
                      written={answers.E}
                      expected={expected.E}
                      assist={analysisAssist}
                      marks={analysisMarks && !analysisAssist}
                      flagged={analysisFlags("E")}
                      onWrite={write("E")}
                    />
                    <AnswerLine
                      id="r"
                      unit="Ω"
                      lead={t(`${P}.analyse.rLead`, {
                        slope: slopeUsed ? slopeUsed.value.toPrecision(3) : "slope",
                      })}
                      written={answers.r}
                      expected={expected.r}
                      assist={analysisAssist}
                      marks={analysisMarks && !analysisAssist}
                      flagged={analysisFlags("r")}
                      onWrite={write("r")}
                    />
                    {lineUncertainty && (
                      <div className="flex flex-col gap-2">
                        <span className="font-mono text-sm text-soft">
                          {t("lab.analyse.uncertainty.slope", {
                            u: showUncertainty(lineUncertainty.slope),
                          })}
                        </span>
                        <QuoteLine
                          symbol="E"
                          unit={graphUnits.x}
                          worked={lineUncertainty.E.worked}
                          percent={lineUncertainty.E.percent}
                        />
                        <QuoteLine
                          symbol="r"
                          unit="Ω"
                          worked={lineUncertainty.r.worked}
                          percent={lineUncertainty.r.percent}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <p className="font-sans text-sm text-soft">
                    {t(`${P}.analyse.otherGraph`, symbols)}
                  </p>
                )}
                {analysisAssist && (
                  <span className="font-sans text-xs text-muted-foreground">
                    {t("lab.analyse.workedOut")}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2 border border-border bg-surface p-4">
            <h2 className="text-sm text-muted-foreground">{t("lab.analyse.calculator")}</h2>
            <Calculator />
          </div>
          {advice.length > 0 && <div className="flex flex-col gap-3">{adviceCards}</div>}
        </section>
      )}
    </section>
  ) : state.step === "question" ? (
    <section
      data-tour="meet"
      className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-background p-4 md:p-6"
    >
      <Meet
        params={{
          emf: E.cell.emf,
          ohms: E.resistor,
          ammeterLeast: world.ammeter.resolution,
          ammeterMax: world.ammeter.scale![1],
          voltmeterLeast: world.voltmeter.resolution,
          voltmeterMax: world.voltmeter.scale![1],
          ruleLeast: METRE_RULE.resolution,
          wireLength: E.wire.length,
        }}
        onDone={() => void finishStep()}
      />
    </section>
  ) : building && !shelfDone ? (
    <section
      data-tour="shelf"
      className="flex min-w-0 flex-1 flex-col items-center gap-4 overflow-y-auto bg-background p-4 md:p-6"
    >
      <Shelf
        picked={shelf.picked}
        wrong={shelf.wrong}
        lit={shelfLit}
        onPick={(item) => void handle.record([{ kind: "ohms-law.shelf", data: { pick: item } }])}
      />
    </section>
  ) : (
    <section
      aria-label={t(`${P}.figure`)}
      className="relative flex min-w-0 flex-1 flex-col items-center justify-center gap-4 bg-background p-4 md:overflow-y-auto md:p-6 md:pt-16"
    >
      <div className="absolute top-5 left-6 hidden flex-col gap-0.5 md:flex">
        <span className="text-sm text-muted-foreground">{t(`${P}.figure`)}</span>
        <span className="font-semibold">
          {measuring ? t(`${P}.measure.title`) : building ? t(`${P}.build.title`) : t(`${P}.title`)}
        </span>
      </div>
      {/* The coach on the bench (LabCoach board): a wrong action is marked at once, with the
          reason beside the apparatus. */}
      {(benchAdvice.length > 0 || backwards.length > 0) && (
        <div
          data-bench-coach
          className="z-20 flex w-full max-w-xl flex-col gap-3 md:absolute md:right-6 md:bottom-6 md:max-w-sm"
        >
          {benchAdvice.map((a) => (
            <div
              key={a.finding.rule}
              role="status"
              className="flex flex-col gap-2.5 border border-warn bg-warn-wash p-3.5"
            >
              <span className="flex items-center gap-2 font-semibold text-warn">
                <TriangleAlertIcon className="size-4" aria-hidden />
                {msg(`${a.finding.key}.title`)}
              </span>
              <span className="text-foreground">{msg(`${a.finding.key}.detail`)}</span>
              {(a.level === "demonstrate" || demo) &&
                hasMessage(`${a.finding.key}.demonstrate`) && (
                  <span className="text-soft">{msg(`${a.finding.key}.demonstrate`)}</span>
                )}
              {demo && (
                <span className="text-soft">
                  {t(`${P}.coach.next`, {
                    from: terminalName(demo[0]),
                    to: terminalName(demo[1]),
                  })}
                </span>
              )}
              {offersFix(tries, a.finding.rule, true) && (
                <span className="text-sm text-danger">{t("lab.coach.secondTry")}</span>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  className="bg-foreground text-background hover:bg-soft"
                  onClick={() => void takeOffWrong()}
                >
                  {t(`${P}.coach.takeOff`)}
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    setDemo(
                      wrongNow[0] ? rightLeadFor(wrongNow[0], bench.leads) : nextLead(bench.leads),
                    )
                  }
                >
                  {t("lab.coach.showMe")}
                </Button>
                {offersFix(tries, a.finding.rule, true) && (
                  <Button onClick={() => void fixWiring()}>{t("lab.coach.fixForMe")}</Button>
                )}
              </div>
            </div>
          ))}
          {backwards.map((m) => {
            const key =
              m === "ammeter"
                ? "findings.ohmsLaw.ammeterReversed"
                : "findings.ohmsLaw.voltmeterReversed";
            return (
              <div
                key={m}
                role="status"
                data-backwards={m}
                className="flex flex-col gap-2.5 border border-warn bg-warn-wash p-3.5"
              >
                <span className="flex items-center gap-2 font-semibold text-warn">
                  <TriangleAlertIcon className="size-4" aria-hidden />
                  {t(`${key}.title` as MessageKey)}
                </span>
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
              </div>
            );
          })}
        </div>
      )}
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
          ...(labels ? { letters: Object.fromEntries(onBench.map((p) => [p, LETTERS[p]])) } : {}),
          label: description,
        }}
        wiring={building}
        chosen={from}
        cue={cueTerminal}
        onChoose={choose}
        onJoin={(a, b) => void join(a, b)}
        onCancel={() => setFrom(undefined)}
      />
      {labels && (
        <figure
          aria-label={t(`${P}.labels.key`)}
          className="order-last flex flex-col gap-1.5 self-stretch border border-border bg-surface px-3.5 py-3 text-sm xl:absolute xl:top-5 xl:right-6 xl:order-none xl:max-w-60 xl:self-auto"
        >
          <figcaption className="font-semibold">{t(`${P}.labels.key`)}</figcaption>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            {onBench.map((p) => (
              <div key={p} className="contents">
                <dt className="font-mono">{LETTERS[p]}</dt>
                <dd>{partName(p)}</dd>
              </div>
            ))}
          </dl>
        </figure>
      )}
      <div role="status" aria-live="polite" className="sr-only">
        {from ? t(`${P}.build.from`, { terminal: terminalName(from) }) : (status ?? "")}
      </div>
      {refusal && (
        <div
          role="alert"
          className="max-w-[520px] border border-primary bg-accent-wash px-4 py-3.5"
        >
          {refusal}
        </div>
      )}
      {measuring && !refusal && meters && (
        <div
          data-tour="readout"
          className="flex items-end gap-6 border border-border bg-surface px-4 py-3"
        >
          {(["ammeter", "voltmeter"] as const).map((m) => (
            <div key={m} className="flex flex-col">
              <span className="text-xs text-muted-foreground">
                {t(`${P}.measure.${m}`, { least: world[m].resolution })}
              </span>
              <span className="font-mono text-[34px] leading-tight font-medium">
                {(m === "ammeter" ? amps : volts).toFixed(2)}{" "}
                <span className="text-base text-muted-foreground">
                  {m === "ammeter" ? "A" : "V"}
                </span>
              </span>
              {meters[m].pinned && (
                <span className="text-xs text-warn">
                  {t(
                    meters[m].pinned === "low"
                      ? `${P}.measure.pinnedLow`
                      : `${P}.measure.pinnedHigh`,
                  )}
                </span>
              )}
            </div>
          ))}
          {keyClosed && (
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground">
                {t(`${P}.measure.keyClosedFor`)}
              </span>
              <span className="font-mono text-[34px] leading-tight font-medium text-warn">
                {keySeconds} <span className="text-base text-muted-foreground">s</span>
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );

  return (
    <LabFrame
      experimentId={E.id}
      handle={handle}
      audio={audio}
      uncertain={uncertain}
      setUncertain={setUncertain}
      advice={advice}
      rowOf={rowOf}
      spokenStep={spokenStepFor(P)}
      playback={playback}
      main={main}
      instructions={
        <>
          {state.step === "question" && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.question.title`)}
              </h2>
              <p className="text-soft">{t(`${P}.question.text`)}</p>
              <OhmsLawDiagram />
            </>
          )}
          {state.step === "predict" && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.predict.title`)}
              </h2>
              <p className="text-soft">{t(`${P}.predict.text`)}</p>
              <div
                data-tour="predict"
                className="flex flex-col gap-2"
                role="group"
                aria-label={t(`${P}.predict.title`)}
              >
                {(["rise", "fall", "same"] as const).map((c) => (
                  <Button
                    key={c}
                    variant={prediction === c ? "default" : "outline"}
                    aria-pressed={prediction === c}
                    onClick={() =>
                      void handle.record([{ kind: "ohms-law.predict", data: { choice: c } }])
                    }
                  >
                    {t(`${P}.predict.${c}`)}
                  </Button>
                ))}
              </div>
              {prediction && (
                <p className="text-muted-foreground">
                  {t(`${P}.predict.saved`, { choice: t(`${P}.predict.${prediction}`) })}
                </p>
              )}
            </>
          )}
          {building && !shelfDone && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.shelf.bench`)}
              </h2>
              <span className="font-mono text-sm text-muted-foreground">
                {t(`${P}.shelf.count`, {
                  n: shelf.picked.size,
                  total: OHMS_LAW_APPARATUS.length,
                })}
              </span>
              <div className="h-1 bg-border" aria-hidden>
                <div
                  className="h-full bg-primary"
                  style={{ width: `${(100 * shelf.picked.size) / OHMS_LAW_APPARATUS.length}%` }}
                />
              </div>
              <ul className="flex flex-col gap-1 text-sm">
                {OHMS_LAW_APPARATUS.filter((p) => shelf.picked.has(p)).map((p) => (
                  <li key={p}>{partName(p)}</li>
                ))}
              </ul>
              <Button
                disabled={!shelf.all}
                onClick={() =>
                  void handle.record([{ kind: "ohms-law.shelf", data: { done: true } }])
                }
              >
                {t(`${P}.shelf.start`)}
              </Button>
            </>
          )}
          {building && shelfDone && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.build.title`)}
              </h2>
              <p className="text-soft">{t(`${P}.build.why`)}</p>
              <OhmsLawDiagram />
              <p className="font-mono text-xs text-muted-foreground">
                {t(`${P}.build.joined`, {
                  count: CORRECT_LEADS.filter(done).length,
                  total: CORRECT_LEADS.length,
                })}
              </p>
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
              {advice
                .filter((a) => a.finding.rule !== "ohms-law-wrong-lead")
                .map((a) => findingCard(a.finding, a.level === "demonstrate"))}
            </>
          )}
          {state.step === "check" && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.check.title`)}
              </h2>
              <div data-tour="checks" className="flex flex-col gap-2">
                {wiringFindings.length ? (
                  wiringFindings.map((f) => findingCard(f))
                ) : (
                  <p className="text-soft">{t(`${P}.check.right`)}</p>
                )}
              </div>
              {wiringFindings.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => void handle.dispatch({ type: "go-to-step", step: "build" })}
                >
                  {t(`${P}.check.fix`)}
                </Button>
              )}
            </>
          )}
          {measuring && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.measure.title`)}
              </h2>
              <p className="text-soft">{t(`${P}.measure.why`)}</p>
              {coachIsOn(state) && (
                <p
                  data-next-reading
                  className="border border-primary bg-accent-wash px-3.5 py-2.5 text-sm"
                >
                  {plan === undefined
                    ? t(`${P}.measure.next.done`)
                    : plan === "none"
                      ? t(`${P}.measure.next.none`)
                      : t(`${P}.measure.next.at`, { pj: (plan * 100).toFixed(1) })}
                </p>
              )}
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
                {target !== undefined && bench.jockey === undefined && (
                  <Button
                    variant="outline"
                    {...cue("goto")}
                    onClick={() => setOver(Number((target * 100).toFixed(1)))}
                  >
                    {t(`${P}.measure.goTo`, { pj: (target * 100).toFixed(1) })}
                  </Button>
                )}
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
                onClick={() => void takeReading()}
              >
                {t(`${P}.measure.take`)}
              </Button>
              {procedure.map((f) => findingCard(f))}
              {readings.length ? (
                <table className="w-full border-collapse font-mono text-sm" data-readings-table>
                  <caption className="pb-1.5 text-left font-sans text-xs text-muted-foreground">
                    {t(`${P}.measure.table.caption`)}
                  </caption>
                  <thead>
                    <tr className="text-left text-muted-foreground">
                      {(["pj", "i", "v"] as const).map((c) => (
                        <th
                          key={c}
                          scope="col"
                          className="border border-border px-2 py-1 font-normal"
                        >
                          {t(`${P}.measure.table.${c}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {readings.map((r) => (
                      <tr key={r.id}>
                        <td className="border border-border px-2 py-1">
                          {r.pj === 0 ? t(`${P}.measure.noContact`) : (r.pj * 100).toFixed(1)}
                        </td>
                        <td className="border border-border px-2 py-1">{r.current.toFixed(2)}</td>
                        <td className="border border-border px-2 py-1">{r.voltage.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <span className="text-sm text-soft">{t(`${P}.measure.none`)}</span>
              )}
              <Button disabled={!readings.length} onClick={() => void finishStep()}>
                {t("lab.steps.finishMeasuring")}
              </Button>
            </>
          )}
          {panel && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {t(`${P}.${state.step}.title` as MessageKey)}
              </h2>
              <p className="text-soft">{t(`${P}.${state.step}.why` as MessageKey)}</p>
              <Button onClick={() => void finishPanelStep()}>
                {state.step === "tabulate"
                  ? t("lab.steps.finishTabulating")
                  : state.step === "plot"
                    ? t("lab.steps.finishPlotting")
                    : t("lab.steps.finishAnalysing")}
              </Button>
            </>
          )}
          {(state.step === "conclude" || state.step === "report") && (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold">
                {stepName(state.step)}
              </h2>
              <p className="text-soft">
                {state.step === "conclude"
                  ? t(`${P}.conclude.text`, {
                      // What the student wrote, or the worked-out value at Auto.
                      E: answers.E?.value
                        ? `${answers.E.value} ${answers.E.unit}`
                        : expected.E
                          ? formatQuantity(expected.E, 3, graphUnits.x)
                          : "E",
                      r: answers.r?.value
                        ? `${answers.r.value} ${answers.r.unit}`
                        : expected.r
                          ? formatQuantity(expected.r, 3, "Ω")
                          : "r",
                    })
                  : t("report.openHint")}
              </p>
              {state.step === "report" && (
                <Link
                  data-tour="report"
                  href={`/lab/${E.id}/report`}
                  className="flex h-9 items-center self-start bg-primary px-3 text-sm font-semibold text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {t("report.open")}
                </Link>
              )}
              {state.step === "conclude" && next && (
                <Button className="self-start" onClick={() => void finishStep()}>
                  {t("lab.steps.continue", { step: stepName(next) })}
                </Button>
              )}
            </>
          )}

          {(state.step === "question" || state.step === "predict" || state.step === "check") &&
            next && (
              <Button
                disabled={state.step === "predict" && !prediction}
                onClick={() => void finishStep()}
              >
                {t("lab.steps.continue", { step: stepName(next) })}
              </Button>
            )}
          {building && shelfDone && (
            <Button onClick={() => void finishBuilding()}>{t("lab.steps.finishBuilding")}</Button>
          )}
        </>
      }
      explanation={
        <>
          <h2 className="font-display text-2xl leading-tight font-bold">
            {t(`${P}.explain.title`)}
          </h2>
          <p className="text-soft">{t(`${P}.explain.text`)}</p>
          <div className="flex flex-col gap-2.5 border border-border bg-background p-4">
            <span className="text-center font-mono text-[22px]">V = E − I r</span>
            <div className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-2.5 gap-y-1 text-sm text-soft">
              {(["V", "E", "I", "r"] as const).map((s) => (
                <span key={s} className="contents">
                  <span className="font-mono text-foreground">{s}</span>
                  <span>{t(`${P}.explain.${s}`)}</span>
                </span>
              ))}
            </div>
          </div>
          <p className="text-soft">{t(`${P}.explain.graph`)}</p>
          <Link
            href={`/lab/${E.id}/sheets`}
            className="self-start text-sm text-accent-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("sheets.link")}
          </Link>
          <Link
            href={`/lab/${E.id}/check`}
            className="self-start text-sm text-accent-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("labData.check.link")}
          </Link>
          {handle.attempt.mode !== "exam" && (
            <Link
              href={`/lab/${E.id}/exam`}
              className="self-start text-sm text-accent-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
            >
              {t("exam.try")}
            </Link>
          )}
        </>
      }
      tips={
        <>
          <h2 className="font-display text-2xl leading-tight font-bold">{t(`${P}.tips.title`)}</h2>
          <ul className="flex list-disc flex-col gap-2 pl-4.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <li key={n}>{t(`${P}.tips.${n}` as MessageKey)}</li>
            ))}
          </ul>
        </>
      }
    />
  );
}
