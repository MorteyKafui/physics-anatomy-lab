"use client";

import { createSimSounds, type SimSounds } from "@pa/audio";
import { hasMessage, t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import { Logo, LogoLoader } from "@pa/ui";
import { FigureViewport } from "@pa/ui/components/figure-viewport";
import { Tip } from "@pa/ui/components/tip";
import { Tour, useFirstRun, type TourStop } from "@pa/ui/components/tour";
import {
  AudioWaveformIcon,
  CameraIcon,
  ChevronDownIcon,
  CircleHelpIcon,
  CircleDotIcon,
  FlaskConicalIcon,
  GaugeIcon,
  LinkIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  RulerIcon,
  StepBackIcon,
  StepForwardIcon,
  TimerIcon,
  Volume2Icon,
  VolumeXIcon,
  WavesIcon,
} from "@pa/ui/icons";
import Link from "next/link";
import {
  Fragment,
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";

import { benchFrame } from "../../lite";
import { keepSimulations } from "../kept";
import { RunClock, type RunMode } from "./clock";
import { CasesField, ChoiceField, HappensPart, More, NumberField } from "./controls";
import { LiveGraph } from "./live-graph";
import { encodeState, foundNow, remember } from "./logic";
import { pickSecret, type Puzzle } from "./puzzle";
import { download, snapshotPng } from "./snapshot";
import { Stopwatch } from "./stopwatch";
import { spanOf, type Action, type Layer, type Simulation } from "./types";
import { WalkPanel } from "./walk-panel";
import "./screen.css";
import "./walk.css";

/** The zoom and pan controls over the apparatus (the shared figure viewport). */
const never = () => () => {};
const VIEW_WORDS = {
  label: t("figure.view.label"),
  zoomIn: t("figure.view.zoomIn"),
  zoomOut: t("figure.view.zoomOut"),
  fit: t("figure.view.fit"),
};
const RATES = [
  { rate: 1, key: "sim.time.real" },
  { rate: 0.01, key: "sim.time.hundredth" },
  { rate: 0.001, key: "sim.time.thousandth" },
] as const;
/** A run is slow enough to watch: these slow it enough to study. */
const RUN_RATES = [
  { rate: 1, key: "sim.time.real" },
  { rate: 0.25, key: "sim.time.quarter" },
  { rate: 0.1, key: "sim.time.tenth" },
] as const;
const TOOL_ICONS: Record<NonNullable<Layer["tool"]>["icon"], ComponentType> = {
  meter: GaugeIcon,
  ruler: RulerIcon,
  waves: WavesIcon,
};
/** The most set-ups "Record this" keeps: more than a graph can show apart. */
const KEEP = 60;
/** How long a set-up must rest before it counts as found, ms. */
const REST_MS = 350;

const STILLNESS = "(prefers-reduced-motion: reduce)";
function useMedia(query: string) {
  return useSyncExternalStore(
    (changed) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", changed);
      return () => m.removeEventListener("change", changed);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** A window's first control takes focus as it opens (one function, so React calls it once). */
const takeFocus = (el: HTMLElement | null) => el?.focus();

/** The parts of the panel that open for more. */
type Part = "puzzles" | "see" | "readings" | "why" | "walk";
/** The tour's stops, in the screen's own words; each part of the screen carries a data-tour mark. */
const TOUR: readonly { id: string; part?: Part }[] = [
  { id: "apparatus" },
  { id: "change" },
  { id: "see", part: "see" },
  { id: "time" },
  { id: "graph" },
  { id: "help" },
];
const TOUR_SEEN = "pa.sim.tour";

/** An icon with its tip, on the rail or in the top bar. */
function IconButton({
  name,
  does,
  side,
  icon: Icon,
  ...button
}: {
  name: string;
  does?: string;
  side: "right" | "bottom";
  icon: ComponentType;
} & Omit<React.ComponentProps<"button">, "name">) {
  return (
    <Tip side={side} name={name} does={does}>
      <button type="button" className="sim-icon" aria-label={name} {...button}>
        <Icon aria-hidden />
      </button>
    </Tip>
  );
}

type Shelf = typeof import("./shelf").SimulationShelf;
type PuzzleCard = typeof import("./puzzle-panel").PuzzlePanel;

/** A puzzle under way: what the bench was before it, the value hidden, and whether it is out yet. */
interface Playing<S> {
  readonly puzzle: Puzzle<S>;
  readonly before: S;
  readonly secret?: number;
  /** The set-up whose graph is given. */
  readonly target?: S;
  readonly out: boolean;
  /** Another go is a fresh card. */
  readonly go: number;
}

/**
 * The simulation screen (design/mockups/redesign/sims.html), shared by every simulation: the
 * apparatus on a stage that fills the screen, tools to pick up at its foot, the graph always
 * under it, and one panel with the question, the number to watch, something to find and what can
 * be changed. Everything more is a press away at the panel's foot. A simulation plugs in as one
 * `Simulation` definition.
 */
export function SimulationScreen<S>({ sim: opens }: { sim: Simulation<S> }) {
  const opening = () => Object.fromEntries(opens.layers.map((l) => [l.id, l.on]));
  const [state, setState] = useState<S>(opens.initial);
  // The kind of apparatus the set-up is of, where there is more than one.
  const sim = opens.forms?.of(state) ?? opens;
  const [layers, setLayers] = useState<Record<string, boolean>>(opening);
  const [pick, setPick] = useState<string | null>(null);
  const [chosenRate, setRate] = useState(sim.rate);
  const [paused, setPaused] = useState(false);
  const [actions, setActions] = useState<Record<string, number>>({});
  const [soundOn, setSoundOn] = useState(true);
  const [said, setSaid] = useState("");
  const [toast, setToast] = useState<ReactNode>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const closeHelp = () => {
    setHelpOpen(false);
    document.querySelector<HTMLElement>('[data-tour="help"]')?.focus();
  };
  const byEscape = (e: ReactKeyboardEvent) => {
    if (e.key !== "Escape" || !helpOpen) return;
    e.stopPropagation();
    closeHelp();
  };
  const [timing, setTiming] = useState(false);
  const [parts, setParts] = useState<Partial<Record<Part, boolean>>>({});
  const [kept, setKept] = useState<readonly S[]>([]);
  const [touring, setTouring] = useState(false);
  // Offered once, for them all: the screen is the same. Each simulation's own tour stays in Help.
  const [tourSeen, markTourSeen] = useFirstRun(TOUR_SEEN);
  const tourStops = useMemo<TourStop[]>(
    () =>
      TOUR.map(({ id }) => {
        // The simulation's own words for a stop where it has them, else the screen's.
        const own = `sim.tour.${sim.id}.${id}`;
        const key = hasMessage(`${own}.title`) ? own : `sim.tour.${id}`;
        return {
          target: `[data-tour="${id}"]`,
          title: t(`${key}.title` as MessageKey),
          text: t(`${key}.text` as MessageKey),
        };
      }),
    [sim.id],
  );
  // What has been found, with what was said when it was, so it never changes afterwards.
  const [found, setFound] = useState<ReadonlyMap<string, string>>(new Map());
  // The walk keeps its own place; Reset starts it afresh. What it said once crossed, or null.
  const [walkRun, setWalkRun] = useState(0);
  const [walkFounds, setWalkFounds] = useState<ReadonlyMap<unknown, string>>(new Map());
  const walkFound = walkFounds.get(sim.walk) ?? null;
  const crossed = useCallback(
    (why: string) =>
      setWalkFounds((was) => (was.has(sim.walk) ? was : new Map(was).set(sim.walk, why))),
    [sim.walk],
  );
  const history = useRef<readonly S[]>([opens.initial]);
  const still = useMedia(STILLNESS);
  // False on the server and in the first render, true in the browser after it.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const plate = useRef<HTMLDivElement>(null);

  // The shelf, with its pictures, loads the first time it is opened.
  const [Shelf, setShelf] = useState<Shelf>();
  const [shelfOpen, setShelfOpen] = useState(false);
  const openShelf = () => {
    setShelfOpen(true);
    if (!Shelf) void import("./shelf").then((m) => setShelf(() => m.SimulationShelf));
  };

  // "Work it out" (ADR 0071). Its card loads the first time a puzzle is started.
  const [playing, setPlaying] = useState<Playing<S> | null>(null);
  const [Card, setCard] = useState<PuzzleCard>();
  const play = (puzzle: Puzzle<S>) => {
    const begin = () => {
      const secret =
        puzzle.kind === "hidden" || puzzle.kind === "aim"
          ? pickSecret(puzzle.secrets, Math.random(), playing?.secret)
          : undefined;
      const target =
        puzzle.kind === "match"
          ? puzzle.targets[
              pickSecret(
                puzzle.targets.map((_, i) => i),
                Math.random(),
                playing?.target && puzzle.targets.indexOf(playing.target),
              )
            ]
          : undefined;
      setPlaying({
        puzzle,
        target,
        before: playing?.before ?? state,
        secret,
        out: puzzle.kind === "match",
        go: (playing?.go ?? 0) + 1,
      });
      setState(
        puzzle.kind === "hidden" || puzzle.kind === "aim"
          ? puzzle.start(secret!)
          : puzzle.kind === "guess"
            ? puzzle.from
            : puzzle.start,
      );
      setSaid("");
    };
    if (Card) begin();
    else
      void import("./puzzle-panel").then((m) => {
        setCard(() => m.PuzzlePanel);
        begin();
      });
  };
  const leavePuzzle = () => {
    if (!playing) return;
    setState(playing.before);
    setPlaying(null);
    setSaid("");
    document.querySelector<HTMLElement>("[data-focus-home]")?.focus();
  };
  const hiding =
    playing && !playing.out && (playing.puzzle.kind === "hidden" || playing.puzzle.kind === "aim")
      ? playing.puzzle
      : null;
  // The sums say what will happen, so they wait until a guess is made as well.
  const sumsAway = Boolean(hiding) || (playing?.puzzle.kind === "guess" && !playing.out);
  const put = hiding?.hides;
  // The one graph a puzzle leaves to be read.
  const alone =
    typeof put?.graph === "object"
      ? put.graph.but
      : put?.graph === "others"
        ? sim.run?.tracks[0].id
        : undefined;
  const away = (list: readonly string[] | undefined, id: string) => Boolean(list?.includes(id));

  // A share link opens on its set-up; the address follows every change.
  // The link is read before the address starts following the state, so nothing overwrites it.
  const [linked, setLinked] = useState(false);
  // Read before the page can be pressed: a moment later, it put back what a quick visitor had typed
  // and took hold of what they had let go.
  useLayoutEffect(() => {
    if (window.location.search)
      setState(opens.decode(window.location.search.slice(1), opens.initial));
  }, [opens]);
  useEffect(() => startTransition(() => setLinked(true)), []);
  const query = encodeState(sim.encode(state));
  useEffect(() => {
    // A puzzle's set-up is not one to share: the address would give the hidden value away.
    if (!linked || playing) return;
    const page = `/simulations/${sim.id}`;
    // After a short pause, not inside the press: a slider dragged end to end writes it once.
    const timer = setTimeout(() => {
      // A visitor who has just left has the next page's address by now: it is not ours to write.
      if (window.location.pathname !== page) return;
      const next = `${page}?${query}`;
      if (`${page}${window.location.search}` !== next)
        // The browser's own, not the one Next.js puts in its place: that one drops a move to another
        // page still on its way, so a link pressed just after a control did nothing.
        History.prototype.replaceState.call(window.history, window.history.state, "", next);
    }, 150);
    return () => clearTimeout(timer);
  }, [query, linked, playing, sim.id]);

  // A press answers first with the control and the apparatus; the readings, the graph and the
  // prompts follow a moment later from this deferred copy, so a slow phone never waits for them.
  const deferred = useDeferredValue(state);
  // Never one kind's words with the other kind's set-up, for the moment between them.
  const shownState = opens.forms && opens.forms.of(deferred) !== sim ? state : deferred;

  // Every set-up the visitor makes, from the state itself: the deferred copy leaves out one that is
  // changed again before it has caught up, and "four times the load" then had nothing to go by.
  useEffect(() => {
    if (!playing) history.current = remember(history.current, state, sim.same);
  }, [state, sim, playing]);

  // The prompts check themselves against what the visitor has done, once it rests: a slider or a
  // ruler swept past the answer has not found it, and what is said is about where it stopped.
  useEffect(() => {
    if (playing) return;
    const past = history.current;
    // What came before this one, which is the newest there once the deferred copy has caught up.
    const before = past.length > 1 && sim.same(past.at(-1)!, shownState) ? past.slice(0, -1) : past;
    const rest = setTimeout(() => {
      const now = foundNow(sim.prompts, shownState, before, found, layers);
      if (now)
        startTransition(() =>
          setFound((was) => new Map(was).set(now.id, now.why(shownState, before))),
        );
    }, REST_MS);
    return () => clearTimeout(rest);
  }, [shownState, sim, found, layers, playing]);

  // Opened once, it is kept for when there is no connection (ADR 0066), after the page has loaded.
  useEffect(() => {
    const timer = setTimeout(() => void keepSimulations([sim.id]), 1000);
    return () => clearTimeout(timer);
  }, [sim.id]);

  // Sound: one player for the screen. It makes its audio context on its first sound, which only
  // ever follows a press (a strike, a pluck), as browsers require; making it costs nothing, so a
  // press re-renders nothing extra for it.
  const [player] = useState<SimSounds>(() => createSimSounds());
  const sounds = useRef<SimSounds>(player);
  useEffect(() => {
    if (!soundOn) sounds.current?.hush();
  }, [soundOn]);
  useEffect(() => () => sounds.current?.hush(), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // A run: let go, paused, stepped, and held again by any change to the set-up.
  const [clock] = useState(() => new RunClock());
  const [mode, setMode] = useState<RunMode>("held");
  useEffect(() => clock.hear(() => setMode(clock.mode)), [clock]);
  // Only a real change: reading the address as the page opens gives the same set-up again, and must
  // not take hold of what a quick visitor has already let go.
  const ran = useRef(state);
  useEffect(() => {
    if (!sim.same(ran.current, state)) clock.hold();
    ran.current = state;
  }, [clock, sim, state]);
  // A run that stops by itself: the clock is told when, and what it came to is said as it does.
  const ends = sim.run?.ends;
  useEffect(() => {
    clock.end = ends?.at(state) ?? Infinity;
    // What was done during the run may end it sooner than where it already is.
    if (clock.time > clock.end) clock.seek(clock.end);
  }, [clock, ends, state]);
  useEffect(() => {
    if (!ends) return;
    let was = false;
    return clock.hear(() => {
      if (clock.over && !was) setSaid(ends.said(state));
      was = clock.over;
    });
  }, [clock, ends, state]);
  const gone = useRef<HTMLSpanElement>(null);
  const told = useRef(-Infinity);
  const unit = sim.run?.time?.unit ?? "s";
  useEffect(
    () =>
      clock.hear(() => {
        // Each new text makes the browser lay the whole panel out again, a third of a frame on a slow
        // phone, and nobody reads sixty a second. Stopped, it is exact.
        const now = performance.now();
        if (clock.mode === "running" && now - told.current < 100) return;
        told.current = now;
        if (gone.current) gone.current.textContent = `${clock.time.toFixed(2)} ${unit}`;
      }),
    [clock, unit],
  );
  const run = sim.run;
  const rates =
    run?.time?.rates ??
    sim.rates ??
    (run ? RUN_RATES : RATES).map((r) => ({ rate: r.rate as number, label: t(r.key) }));
  // Another kind of apparatus may have none of the speed that was chosen.
  const rate = rates.some((r) => r.rate === chosenRate) ? chosenRate : sim.rate;
  useEffect(() => {
    if (mode !== "running" || still) return;
    let last = 0;
    let frame = requestAnimationFrame(function tick(now) {
      // A page left and come back to goes on from where it was, not from where it would be.
      if (last) {
        clock.advance((Math.min(now - last, 100) / 1000) * rate);
        benchFrame(now - last);
      }
      last = now;
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [clock, mode, rate, still]);
  const again = run?.again;
  useEffect(() => {
    if (!again) return;
    return clock.hear(() => {
      if (clock.mode === "held") setState(again);
    });
  }, [again, clock]);
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const release = useCallback(() => {
    if (!run) return;
    if (clock.mode !== "held") {
      clock.hold();
      return;
    }
    setSaid(run.said);
    // With motion reduced the whole graph is drawn at once, and Step moves through it.
    if (still) clock.step(spanOf(run, latest.current) * 0.999);
    else clock.go();
  }, [clock, run, still]);

  // A puzzle's answer that is let go to be seen: once the bench has been set to it and held.
  const goNext = useRef(false);
  useEffect(() => {
    if (!goNext.current) return;
    goNext.current = false;
    clock.hold();
    release();
  }, [clock, release, state]);

  const act = useCallback(
    (id: string) => {
      const during = sim.actions.find((a) => a.id === id)?.during;
      const change = sim.actions.find((a) => a.id === id);
      if (change?.off?.(latest.current)) return;
      if (id === "release" && run) release();
      else if (change?.set) {
        const next = change.set(latest.current);
        setState(next);
        if (change.said) setSaid(change.said(next));
      } else if (during) {
        if (during.done(latest.current)) return;
        if (clock.mode === "held") release();
        const { time } = clock;
        setState((s) => during.set(s, time));
        setSaid(during.said);
      } else setActions((a) => ({ ...a, [id]: (a[id] ?? 0) + 1 }));
    },
    [clock, release, run, sim.actions],
  );
  const letters = useMemo(
    () => Object.fromEntries(sim.legend.map((e) => [e.group, e.letter])),
    [sim.legend],
  );
  const clear = useCallback(() => setKept([]), []);

  const reset = () => {
    setPlaying(null);
    setState(opens.initial);
    setWalkRun((n) => n + 1);
    setLayers(opening());
    setPick(null);
    setRate(opens.rate);
    setPaused(false);
    clock.hold();
    setTiming(false);
    setKept([]);
    setSaid("");
    sounds.current?.hush();
    setToast(t("sim.reset.done"));
  };
  const record = () => {
    setKept((all) => (all.some((s) => sim.same(s, state)) ? all : [...all, state].slice(-KEEP)));
    setSaid(t("sim.record.said", { what: sim.readout(state) }));
  };
  const share = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setToast(t("sim.share.copied"));
    } catch {
      setToast(
        <>
          {t("sim.share.manual")}{" "}
          <span style={{ fontFamily: "var(--font-geist-mono)" }}>{url}</span>
        </>,
      );
    }
  };
  const snapshot = async () => {
    const [svg, ...over] = [
      ...(plate.current?.querySelectorAll<SVGSVGElement>("svg.iso-svg") ?? []),
    ];
    if (!svg) return;
    const styles = getComputedStyle(document.documentElement);
    const blob = await snapshotPng({
      svg,
      layers: over,
      pictures: [...plate.current!.querySelectorAll<HTMLCanvasElement>("canvas[data-picture-of]")],
      title: `${sim.name}, ${sim.subtitle}`,
      lines: sim.readings(state).map((r) => `${r.label}: ${r.value}`),
      background: styles.getPropertyValue("--pa-ink-1000").trim() || "black",
      ink: styles.getPropertyValue("--pa-text").trim() || "white",
    });
    if (!blob) return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const name = `${sim.id}-${stamp}.png`;
    download(blob, name);
    setToast(t("sim.snapshot.saved", { name }));
  };

  const shownLayers = put?.layers
    ? Object.fromEntries(
        Object.entries(layers).map(([id, on]) => [id, on && !away(put.layers, id)]),
      )
    : layers;
  const ctx = {
    state,
    set: setState,
    layers: shownLayers,
    pick,
    rate,
    paused,
    still,
    actions,
    letters,
    sounds: soundOn ? player : null,
    say: setSaid,
    clock,
    act,
    hiding: Boolean(hiding),
  };
  const inside = sim.inside?.(ctx);
  const nameOf = (a: Action<S>) => (typeof a.label === "string" ? a.label : a.label(state));
  const cases = sim.cases && !hiding && (!sim.cases.after || found.has(sim.cases.after)) && (
    <CasesField cases={sim.cases} found={found} state={state} onChange={setState} />
  );
  const toggle = (id: string) => {
    const instead = sim.layers.find((l) => l.id === id)?.instead ?? [];
    setLayers((all) => ({
      ...all,
      ...(all[id] ? {} : Object.fromEntries(instead.map((other) => [other, false]))),
      [id]: !all[id],
    }));
  };
  const more = (id: Part, title: string, body: () => ReactNode) => (
    <More
      id={id}
      title={title}
      open={Boolean(parts[id])}
      onOpen={(open) => setParts((all) => ({ ...all, [id]: open }))}
    >
      {parts[id] ? body() : null}
    </More>
  );
  const stopped = run ? mode !== "running" : paused;
  // Under the first control where that is the case; else after them all, so no slider is pushed away.
  const caseFirst = !sim.cases && sim.controls[0]?.kind === "choice";
  const happens = sim.happens && <HappensPart happens={sim.happens(shownState)} />;
  const watch = sim.watch(shownState);
  const next = sim.prompts.find((p) => !found.has(p.id));
  const mine = [...found].filter(([id]) => sim.prompts.some((p) => p.id === id));
  const last = mine.at(-1);

  // It has a place of its own and lies over nothing: the top bar, or on a phone under Try this.
  const offer = (place: "bar" | "panel") =>
    tourSeen === false && !touring ? (
      <div
        className="sim-offer"
        data-place={place}
        role="region"
        aria-label={t("sim.tour.offerLabel")}
      >
        <span>{t("sim.tour.offer")}</span>
        <button
          type="button"
          data-main=""
          onClick={() => {
            markTourSeen();
            setTouring(true);
          }}
        >
          {t("sim.tour.start")}
        </button>
        <button
          type="button"
          onClick={() => {
            markTourSeen();
            setToast(t("sim.tour.done"));
          }}
        >
          {t("sim.tour.notNow")}
        </button>
      </div>
    ) : null;

  return (
    <div
      className="sim-root iso"
      data-run={run ? "" : undefined}
      data-build={sim.build ? "" : undefined}
      style={{ "--sim-hue": sim.colour } as CSSProperties}
    >
      <header className="sim-top">
        <h1>
          <button
            type="button"
            className="sim-switch"
            aria-haspopup="dialog"
            aria-expanded={shelfOpen}
            onClick={openShelf}
          >
            <i aria-hidden />
            <span>{sim.name}</span>
            <ChevronDownIcon aria-hidden />
          </button>
        </h1>
        {offer("bar")}
        <div className="sim-tools">
          <IconButton
            side="bottom"
            name={t("sim.sound.label")}
            does={t(soundOn ? "sim.sound.on" : "sim.sound.off")}
            icon={soundOn ? Volume2Icon : VolumeXIcon}
            aria-pressed={soundOn}
            onClick={() => setSoundOn((on) => !on)}
          />
          {/* Both would give a hidden value away. */}
          {!playing && (
            <>
              <IconButton
                side="bottom"
                name={t("sim.snapshot")}
                does={t("sim.snapshot.does")}
                icon={CameraIcon}
                onClick={() => void snapshot()}
              />
              <IconButton
                side="bottom"
                name={t("sim.share")}
                does={t("sim.share.does")}
                icon={LinkIcon}
                onClick={() => void share()}
              />
            </>
          )}
          <IconButton
            side="bottom"
            name={t("sim.reset")}
            does={t("sim.reset.does")}
            icon={RotateCcwIcon}
            onClick={reset}
          />
        </div>
      </header>

      <main
        className="sim-stage"
        aria-label={t("sim.figure")}
        data-inside={inside ? "" : undefined}
      >
        <div className="sim-bench" ref={plate} data-tour="apparatus">
          <p className="sim-hint" data-warns={sim.build?.warns(state) ? "" : undefined}>
            {typeof sim.hint === "string" ? sim.hint : sim.hint(state)}
          </p>
          <FigureViewport words={VIEW_WORDS} className="sim-view">
            <div className="sim-fit">{sim.figure(ctx)}</div>
          </FigureViewport>
          {timing && <Stopwatch clock={clock} unit={unit} />}
          {/* The apparatus is drawn by the browser: until it is, its loader stands in. */}
          {!drawn && (
            <span className="sim-loading">
              <LogoLoader of={sim.id} size={260} label={t("sim.loading")} />
            </span>
          )}
        </div>
        {inside && <div className="sim-inside">{inside}</div>}
        <div className="sim-tray" role="group" aria-label={t("sim.tray")}>
          {run && (
            <button type="button" className="sim-go" onClick={release}>
              {mode === "held" ? run.release : run.hold}
            </button>
          )}
          {sim.layers.map((l) => {
            if (!l.tool || away(put?.layers, l.id)) return null;
            const Icon = TOOL_ICONS[l.tool.icon];
            return (
              <Tip key={l.id} side="top" name={l.label} does={l.tool.does}>
                <button
                  type="button"
                  aria-pressed={Boolean(layers[l.id])}
                  onClick={() => toggle(l.id)}
                >
                  <Icon aria-hidden />
                  {l.label}
                </button>
              </Tip>
            );
          })}
          {sim.actions.map((a) =>
            !a.tray || away(put?.actions, a.id) ? null : (
              <Tip key={a.id} side="top" name={nameOf(a)} does={a.tray.does}>
                <button
                  type="button"
                  aria-pressed={a.tray.on?.(state)}
                  aria-disabled={a.off?.(state) || undefined}
                  onClick={() => act(a.id)}
                >
                  {nameOf(a)}
                </button>
              </Tip>
            ),
          )}
          {run?.stopwatch && (
            <Tip side="top" name={t("sim.stopwatch")} does={t("sim.stopwatch.does")}>
              <button type="button" aria-pressed={timing} onClick={() => setTiming(!timing)}>
                <TimerIcon aria-hidden />
                {t("sim.stopwatch")}
              </button>
            </Tip>
          )}
          {put?.graph !== true && (
            <Tip side="top" name={t("sim.record")} does={t("sim.record.does")}>
              <button type="button" onClick={record}>
                <CircleDotIcon aria-hidden />
                {t("sim.record")}
              </button>
            </Tip>
          )}
        </div>
      </main>

      {sim.build && (
        <section className="sim-parts" aria-label={t("sim.box")}>
          {sim.build.box(ctx)}
        </section>
      )}

      <aside className="sim-side" tabIndex={-1} data-focus-home aria-label={t("sim.panel")}>
        <div>
          <h2>{sim.question}</h2>
          <p className="sim-lead">{sim.lead}</p>
        </div>
        {!put?.watch && (
          <p className="sim-watch" data-watch>
            <span>{watch.value}</span> <small>{watch.unit}</small>
          </p>
        )}
        <div>
          <div className="sim-acts">
            {run && (
              <div data-control="release">
                <button type="button" className="sim-act" data-main="" onClick={release}>
                  {mode === "held" ? run.release : run.hold}
                </button>
              </div>
            )}
            {sim.actions.map((a, i) =>
              a.tray || (a.after && !found.has(a.after)) || away(put?.actions, a.id) ? null : (
                <div key={a.id} data-control={a.id}>
                  <button
                    type="button"
                    className="sim-act"
                    data-main={i === 0 && !run ? "" : undefined}
                    aria-disabled={(a.during?.done(state) ?? a.off?.(state)) || undefined}
                    onClick={() => act(a.id)}
                  >
                    {a.during?.done(state) ? a.during.after : nameOf(a)}
                  </button>
                </div>
              ),
            )}
          </div>
          <p className="sim-said" role="status" aria-live="polite">
            {said}
          </p>
        </div>

        {playing && Card ? (
          <Card
            key={playing.go}
            puzzle={playing.puzzle as Puzzle<unknown>}
            state={state}
            onDone={() => setPlaying((p) => p && { ...p, out: true })}
            onAgain={() => play(playing.puzzle)}
            target={playing.target}
            secret={playing.secret}
            clock={clock}
            span={run ? spanOf(run, playing.target ?? state) : 0}
            onSee={(to, go) => {
              goNext.current = go;
              setPlaying((p) => p && { ...p, out: true });
              setState(to as S);
            }}
            onLeave={leavePuzzle}
          />
        ) : (
          <section
            className="sim-try"
            aria-label={t("sim.panel.try")}
            data-done={next ? undefined : ""}
          >
            {last && (
              <p key={last[0]} role="status" data-prompt={last[0]} data-found="">
                <b>{t("sim.try.found")}</b> {last[1]}
              </p>
            )}
            <div>
              <b>{t(next ? (last ? "sim.try.next" : "sim.panel.try") : "sim.try.all")}</b>
              <span className="sim-muted">
                {t("sim.try.count", { n: mine.length, total: sim.prompts.length })}
              </span>
            </div>
            <p data-prompt={next?.id}>
              {!next
                ? t("sim.try.free")
                : typeof next.text === "string"
                  ? next.text
                  : next.text(shownState)}
            </p>
          </section>
        )}
        {!playing && offer("panel")}

        <div className="sim-controls" data-tour="change">
          {sim.build ? sim.build.picked(ctx) : cases}
          {sim.controls.map((c, i) =>
            away(put?.controls, c.id) || c.when?.(state) === false ? null : (
              <Fragment key={c.id}>
                {c.kind === "number" ? (
                  <NumberField control={c} state={state} onChange={setState} />
                ) : (
                  <ChoiceField control={c} state={state} onChange={setState} />
                )}
                {i === 0 && caseFirst && !sumsAway && happens}
              </Fragment>
            ),
          )}
          {!caseFirst && !sumsAway && happens}
          {sim.build && cases}
        </div>

        <div className="sim-ctl" data-tour="time" role="group" aria-label={t("sim.time")}>
          <span className="sim-lab">{t("sim.time")}</span>
          <div className="sim-time">
            <Tip side="top" name={t(stopped ? "sim.time.play" : "sim.time.pause")}>
              <button
                type="button"
                className="sim-pause"
                aria-label={t(stopped ? "sim.time.play" : "sim.time.pause")}
                onClick={() => {
                  if (!run) setPaused((p) => !p);
                  else if (mode === "running") clock.pause();
                  else if (mode === "held") release();
                  else if (!still) clock.go();
                }}
              >
                {stopped ? <PlayIcon aria-hidden /> : <PauseIcon aria-hidden />}
              </button>
            </Tip>
            {run && (
              <Tip
                side="top"
                name={t("sim.time.back")}
                does={t("sim.time.back.does", { s: `${run.step} ${unit}` })}
              >
                <button
                  type="button"
                  className="sim-pause"
                  aria-label={t("sim.time.back")}
                  onClick={() => clock.step(-run.step)}
                >
                  <StepBackIcon aria-hidden />
                </button>
              </Tip>
            )}
            {run && (
              <Tip
                side="top"
                name={t("sim.time.step")}
                does={t("sim.time.step.does", { s: `${run.step} ${unit}` })}
              >
                <button
                  type="button"
                  className="sim-pause"
                  aria-label={t("sim.time.step")}
                  onClick={() => clock.step(run.step)}
                >
                  <StepForwardIcon aria-hidden />
                </button>
              </Tip>
            )}
            {/* What is always slowed has no speeds to choose. */}
            {!sim.slowed && (
              <div className="sim-seg">
                {rates.map((r) => (
                  <button
                    key={r.rate}
                    type="button"
                    aria-pressed={rate === r.rate}
                    onClick={() => setRate(r.rate)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          {run && (
            <span className="sim-gone">
              {t("sim.time.gone")} <span ref={gone} data-clock />
            </span>
          )}
          {(still || (rate === 1 && !run) || sim.slowed) && (
            <span className="sim-muted">
              {still ? t("sim.time.still") : (sim.slowed ?? sim.timeNote)}
            </span>
          )}
        </div>

        {sim.puzzles &&
          !playing &&
          more("puzzles", t("sim.puzzle.title"), () => (
            <>
              <p className="sim-muted">{t("sim.puzzle.lead")}</p>
              {sim.puzzles!.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="sim-act"
                  data-start={p.id}
                  onClick={() => play(p)}
                >
                  {p.name}
                </button>
              ))}
            </>
          ))}
        {more("see", t("sim.panel.see"), () => (
          <>
            <div>
              {sim.layers.map((l) =>
                l.tool || away(put?.layers, l.id) ? null : (
                  <label key={l.id} className="sim-check">
                    <input
                      type="checkbox"
                      checked={Boolean(layers[l.id])}
                      onChange={() => toggle(l.id)}
                    />
                    {l.label}
                  </label>
                ),
              )}
            </div>
            <span className="sim-muted">{t("sim.legend.hint")}</span>
            <ol className="sim-legend" aria-label={t("sim.legend")}>
              {sim.legend.map((e) => (
                <li key={e.group}>
                  <button
                    type="button"
                    aria-pressed={pick === e.group}
                    onClick={() => setPick((p) => (p === e.group ? null : e.group))}
                  >
                    <b>{e.letter}</b> {e.label}
                  </button>
                </li>
              ))}
            </ol>
          </>
        ))}
        {!sumsAway &&
          more("readings", t("sim.panel.readings"), () => (
            <dl className="sim-readings">
              {sim.readings(shownState).map((r) => (
                <div key={r.id} className="contents">
                  <dt>{r.label}</dt>
                  <dd data-status={r.status ? "" : undefined} data-reading={r.id}>
                    {r.value}
                  </dd>
                </div>
              ))}
            </dl>
          ))}
        {more("why", t("sim.panel.why"), () => (
          <p className="sim-why">{sim.why}</p>
        ))}
        {!playing &&
          more("walk", t("sim.walk.title"), () => (
            <WalkPanel
              key={`${walkRun} ${sim.walk.label}`}
              walk={sim.walk}
              state={shownState}
              found={walkFound}
              onCross={crossed}
            />
          ))}
      </aside>

      {put?.graph === true ? (
        <section className="sim-graph" data-tour="graph" aria-label={t("sim.graph")}>
          <p className="sim-away">{t("sim.puzzle.away")}</p>
        </section>
      ) : (
        <LiveGraph
          // A puzzle that gives a graph opens on it; another kind of apparatus, on its own first one.
          key={
            playing?.target === undefined
              ? `free${alone ?? ""}${(sim.run?.tracks[0] ?? sim.graphs[0]).id}`
              : `aim-${playing.go}`
          }
          only={alone}
          target={playing?.target}
          first={playing?.puzzle.kind === "match" ? playing.puzzle.track : undefined}
          graphs={sim.graphs}
          run={run}
          clock={clock}
          state={shownState}
          kept={opens.forms ? kept.filter((s) => opens.forms!.of(s) === sim) : kept}
          readout={hiding ? "" : sim.readout(shownState)}
          onClear={clear}
        />
      )}

      <nav className="sim-rail" aria-label={t("sim.rail")}>
        <Tip side="right" name={t("sim.rail.home")} does={t("sim.rail.home.does")}>
          <Link
            prefetch={false}
            href="/"
            className="sim-icon sim-home"
            aria-label={t("sim.rail.home")}
          >
            <Logo size={30} />
          </Link>
        </Tip>
        <Tip side="right" name={t("sim.rail.experiments")} does={t("sim.rail.experiments.does")}>
          <Link
            prefetch={false}
            href="/experiments"
            className="sim-icon"
            aria-label={t("sim.rail.experiments")}
          >
            <FlaskConicalIcon aria-hidden />
          </Link>
        </Tip>
        <Tip side="right" name={t("sim.back")} does={t("sim.rail.simulations.does")}>
          <Link
            prefetch={false}
            href="/simulations"
            className="sim-icon"
            aria-current="true"
            aria-label={t("sim.back")}
          >
            <AudioWaveformIcon aria-hidden />
          </Link>
        </Tip>
        <IconButton
          side="right"
          name={t("sim.help")}
          does={t("sim.help.does")}
          icon={CircleHelpIcon}
          data-tour="help"
          aria-expanded={helpOpen}
          aria-controls="sim-help"
          onClick={() => setHelpOpen((o) => !o)}
          onKeyDown={byEscape}
        />
      </nav>
      {helpOpen ? (
        <div
          id="sim-help"
          className="sim-pop"
          role="dialog"
          aria-label={t("sim.help")}
          onKeyDown={byEscape}
        >
          <button
            ref={takeFocus}
            type="button"
            onClick={() => {
              setHelpOpen(false);
              setTouring(true);
            }}
          >
            {t("sim.help.tour")}
          </button>
          <button type="button" aria-expanded={keysOpen} onClick={() => setKeysOpen((o) => !o)}>
            {t("sim.help.keys")}
          </button>
          {keysOpen ? <p>{t("sim.help.keysText")}</p> : null}
          <button type="button" onClick={closeHelp}>
            {t("sim.help.close")}
          </button>
        </div>
      ) : null}
      {Shelf && <Shelf current={sim.id} open={shelfOpen} onOpenChange={setShelfOpen} />}
      {touring ? (
        <Tour
          stops={tourStops}
          words={{
            label: t("sim.tour.label"),
            stop: (n, count) => t("sim.tour.stop", { n, count }),
            skip: t("sim.tour.skip"),
            back: t("sim.tour.back"),
            next: t("sim.tour.next"),
            finish: t("sim.tour.finish"),
          }}
          onStop={(i) => {
            const part = TOUR[i]?.part;
            if (part) setParts((all) => ({ ...all, [part]: true }));
          }}
          onClose={() => {
            setTouring(false);
            setToast(t("sim.tour.done"));
          }}
        />
      ) : null}
      {toast ? (
        <div className="sim-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
