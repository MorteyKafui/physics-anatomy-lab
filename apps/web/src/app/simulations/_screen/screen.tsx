"use client";

import { createSimSounds, type SimSounds } from "@pa/audio";
import { hasMessage, t } from "@pa/i18n";
import "@pa/i18n/simulations";
import Link from "next/link";
import {
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { ChoiceField, LiveGraph, NumberField } from "./controls";
import { LogoLoader } from "@pa/ui";
import { FigureViewport } from "@pa/ui/components/figure-viewport";
import { Tour, useFirstRun, type TourStop } from "@pa/ui/components/tour";

import { encodeState, foundPrompts, remember } from "./logic";
import { useTabLine } from "./tab-line";
import { download, snapshotPng } from "./snapshot";
import type { Simulation } from "./types";
import { WalkPanel } from "./walk-panel";
import "./screen.css";

/** The zoom, pan and line-drawing controls over the apparatus (the shared figure viewport). */
const never = () => () => {};
const VIEW_WORDS = {
  label: t("figure.view.label"),
  zoomIn: t("figure.view.zoomIn"),
  zoomOut: t("figure.view.zoomOut"),
  fit: t("figure.view.fit"),
};

/** The panel's parts, in order; on a phone each is a tab of the bottom sheet. */
const SECTIONS = ["change", "see", "readings", "try", "why"] as const;
type Section = (typeof SECTIONS)[number];
const TAB_LABEL: Record<Section, Parameters<typeof t>[0]> = {
  change: "sim.panel.change",
  see: "sim.panel.see",
  readings: "sim.panel.readingsShort",
  try: "sim.panel.try",
  why: "sim.panel.whyShort",
};
const RATES = [
  { rate: 1, key: "sim.time.real" },
  { rate: 0.01, key: "sim.time.hundredth" },
  { rate: 0.001, key: "sim.time.thousandth" },
] as const;

const SMALL_NOTICE = "pa.sim.smallScreen";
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

const readFlag = (key: string) => {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};
const writeFlag = (key: string) => {
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    // Private mode: the notice just comes back next time.
  }
};

function Icon({ d }: { d: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
const ICONS = {
  soundOn: "M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14",
  soundOff: "M11 5L6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6",
  camera:
    "M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  reset: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5",
  link: "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7",
  help: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20",
};

/**
 * The simulation screen (design/mockups/Simulation.dc.html), shared by every simulation: the top
 * bar, the live figure with its lettered legend, time controls, the live graph, and the panel of
 * Change, See, Readings, Try this and Why. A simulation plugs in as one `Simulation` definition.
 */
/** The tour's stops, in the screen's own words; each simulation's parts carry the data-tour marks. */
const TOUR: readonly { id: string; section?: Section }[] = [
  { id: "apparatus" },
  { id: "change", section: "change" },
  { id: "see", section: "see" },
  { id: "time" },
  { id: "graph" },
  { id: "help" },
];
const TOUR_SEEN = "pa.sim.tour";

export function SimulationScreen<S>({ sim }: { sim: Simulation<S> }) {
  const [state, setState] = useState<S>(sim.initial);
  const [layers, setLayers] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(sim.layers.map((l) => [l.id, l.on])),
  );
  const [pick, setPick] = useState<string | null>(null);
  const [rate, setRate] = useState(sim.rate);
  const [paused, setPaused] = useState(false);
  const [actions, setActions] = useState<Record<string, number>>({});
  const [soundOn, setSoundOn] = useState(true);
  const [said, setSaid] = useState("");
  const [toast, setToast] = useState<ReactNode>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [tab, setTab] = useState<Section>("change");
  const [folded, setFolded] = useState(false);
  // The small-screen notice is in the page from the start (CSS shows it on phones only), so it
  // never arrives late and pushes the apparatus down; a visitor who put it away loses it on load.
  const [notice, setNotice] = useState(true);
  const [touring, setTouring] = useState(false);
  // Offered once for each simulation: each has its own tour.
  const [tourSeen, markTourSeen] = useFirstRun(`${TOUR_SEEN}:${sim.id}`);
  const tourStops = useMemo<TourStop[]>(
    () =>
      TOUR.map(({ id }) => {
        // The simulation's own words for a stop where it has them, else the screen's.
        const own = `sim.tour.${sim.id}.${id}`;
        const key = hasMessage(`${own}.title`) ? own : `sim.tour.${id}`;
        return {
          target: `[data-tour="${id}"]`,
          title: t(`${key}.title` as Parameters<typeof t>[0]),
          text: t(`${key}.text` as Parameters<typeof t>[0]),
        };
      }),
    [sim.id],
  );
  const [found, setFound] = useState<ReadonlySet<string>>(new Set());
  // The walk keeps its own place; Reset starts it afresh. What it said once crossed, or null.
  const [walkRun, setWalkRun] = useState(0);
  const [walkFound, setWalkFound] = useState<string | null>(null);
  const crossed = useCallback((why: string) => setWalkFound((was) => was ?? why), []);
  const history = useRef<readonly S[]>([sim.initial]);
  const still = useMedia(STILLNESS);
  // False on the server and in the first render, true in the browser after it.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const small = useMedia("(max-width: 640px)");
  // The phone's tab bar: one line slides to the chosen tab (tab-line.ts); a key moves it at once.
  const tabList = useRef<HTMLDivElement>(null);
  const byKey = useRef(false);
  useTabLine(tabList, small ? tab : null, byKey, small);
  const plate = useRef<HTMLDivElement>(null);

  // A share link opens on its set-up; the address follows every change.
  // The link is read before the address starts following the state, so nothing overwrites it.
  const [linked, setLinked] = useState(false);
  useEffect(() => {
    if (window.location.search) setState(sim.decode(window.location.search.slice(1), sim.initial));
    setNotice(!readFlag(SMALL_NOTICE));
    setLinked(true);
  }, [sim]);
  const query = encodeState(sim.encode(state));
  useEffect(() => {
    if (!linked) return;
    // After a short pause, not inside the press: a slider dragged end to end writes it once.
    const timer = setTimeout(() => {
      const next = `${window.location.pathname}?${query}`;
      if (`${window.location.pathname}${window.location.search}` !== next)
        window.history.replaceState(null, "", next);
    }, 150);
    return () => clearTimeout(timer);
  }, [query, linked]);

  // A press answers first with the control and the apparatus; the readings, the graph and the
  // prompts follow a moment later from this deferred copy, so a slow phone never waits for them.
  const shownState = useDeferredValue(state);

  // The prompts check themselves against what the visitor has done, out of the press's way.
  useEffect(() => {
    const before = history.current;
    history.current = remember(before, shownState, sim.same);
    startTransition(() =>
      setFound((was) => {
        const next = foundPrompts(sim.prompts, shownState, before, was);
        return next.size === was.size ? was : next;
      }),
    );
  }, [shownState, sim]);

  // Sound: one player for the screen. It makes its audio context on its first sound, which only
  // ever follows a press (a strike, a pluck), as browsers require; making it costs nothing, so a
  // press re-renders nothing extra for it.
  const [player] = useState<SimSounds>(() => createSimSounds());
  const sounds = useRef<SimSounds>(player);
  useEffect(() => {
    if (!soundOn) sounds.current?.hush();
  }, [soundOn]);
  useEffect(() => () => sounds.current?.hush(), []);

  const showToast = useCallback((node: ReactNode) => {
    setToast(node);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const act = useCallback((id: string) => {
    setActions((a) => ({ ...a, [id]: (a[id] ?? 0) + 1 }));
  }, []);
  const letters = useMemo(
    () => Object.fromEntries(sim.legend.map((e) => [e.group, e.letter])),
    [sim.legend],
  );

  const reset = () => {
    setState(sim.initial);
    setWalkRun((n) => n + 1);
    setLayers(Object.fromEntries(sim.layers.map((l) => [l.id, l.on])));
    setPick(null);
    setRate(sim.rate);
    setPaused(false);
    sounds.current?.hush();
    showToast(t("sim.reset.done"));
  };
  const share = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      showToast(t("sim.share.copied"));
    } catch {
      showToast(
        <>
          {t("sim.share.manual")}{" "}
          <span style={{ fontFamily: "var(--font-geist-mono)" }}>{url}</span>
        </>,
      );
    }
  };
  const snapshot = async () => {
    const [svg, ...layers] = [
      ...(plate.current?.querySelectorAll<SVGSVGElement>("svg.iso-svg") ?? []),
    ];
    if (!svg) return;
    const styles = getComputedStyle(document.documentElement);
    const blob = await snapshotPng({
      svg,
      layers,
      title: `${sim.name}, ${sim.subtitle}`,
      lines: sim.readings(state).map((r) => `${r.label}: ${r.value}`),
      background: styles.getPropertyValue("--pa-ink-1000").trim() || "black",
      ink: styles.getPropertyValue("--pa-text").trim() || "white",
    });
    if (!blob) return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const name = `${sim.id}-${stamp}.png`;
    download(blob, name);
    showToast(t("sim.snapshot.saved", { name }));
  };

  const figure = sim.figure({
    state,
    set: setState,
    layers,
    pick,
    rate,
    paused,
    still,
    actions,
    letters,
    sounds: soundOn ? player : null,
    say: setSaid,
    act,
  });
  const readings = sim.readings(shownState);
  const graph = sim.graph(shownState);

  const section = (id: Section, title: string, body: ReactNode) => (
    <section
      key={id}
      className="sim-section"
      id={`sim-${id}`}
      role={small ? "tabpanel" : undefined}
      aria-labelledby={small ? `sim-tab-${id}` : `sim-h-${id}`}
      data-current={!small || tab === id ? "" : undefined}
      data-tour={id}
    >
      <h2 id={`sim-h-${id}`}>{title}</h2>
      {body}
    </section>
  );

  return (
    <div className="sim-root iso">
      <header className="sim-top">
        <Link prefetch={false} className="sim-back" href="/simulations">
          ← {t("sim.back")}
        </Link>
        <span className="sim-rule" aria-hidden="true" />
        <h1 className="sim-title" style={{ margin: 0, fontSize: "inherit" }}>
          <span className="sim-swatch" style={{ background: sim.colour }} aria-hidden="true" />
          <b>{sim.name}</b>
          <span>{sim.subtitle}</span>
        </h1>
        <div className="sim-tools">
          <button
            type="button"
            className="sim-btn"
            aria-pressed={soundOn}
            aria-label={small ? t("sim.sound.label") : undefined}
            onClick={() => {
              setSoundOn((on) => !on);
            }}
          >
            <span className="sim-btn-icon">
              <Icon d={soundOn ? ICONS.soundOn : ICONS.soundOff} />
            </span>
            <span className="sim-btn-text">{soundOn ? t("sim.sound.on") : t("sim.sound.off")}</span>
          </button>
          <button
            type="button"
            className="sim-btn"
            aria-label={small ? t("sim.snapshot") : undefined}
            onClick={() => void snapshot()}
          >
            <span className="sim-btn-icon">
              <Icon d={ICONS.camera} />
            </span>
            <span className="sim-btn-text">{t("sim.snapshot")}</span>
          </button>
          <button
            type="button"
            className="sim-btn"
            aria-label={small ? t("sim.reset") : undefined}
            onClick={reset}
          >
            <span className="sim-btn-icon">
              <Icon d={ICONS.reset} />
            </span>
            <span className="sim-btn-text">{t("sim.reset")}</span>
          </button>
          <button
            type="button"
            className="sim-btn"
            aria-label={small ? t("sim.share") : undefined}
            onClick={() => void share()}
          >
            <span className="sim-btn-icon">
              <Icon d={ICONS.link} />
            </span>
            <span className="sim-btn-text">{t("sim.share")}</span>
          </button>
          <button
            type="button"
            className="sim-btn"
            data-tour="help"
            aria-label={t("sim.help")}
            aria-expanded={helpOpen}
            aria-controls="sim-help"
            onClick={() => setHelpOpen((o) => !o)}
            style={{
              width: 40,
              padding: 0,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon d={ICONS.help} />
          </button>
          {helpOpen ? (
            <div
              id="sim-help"
              className="sim-pop"
              role="dialog"
              aria-label={t("sim.help")}
              onKeyDown={(e) => {
                if (e.key === "Escape") setHelpOpen(false);
              }}
            >
              <button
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
              <button type="button" onClick={() => setHelpOpen(false)}>
                {t("sim.help.close")}
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <div className="sim-grid">
        <section className="sim-bench" aria-label={t("sim.figure")}>
          {notice ? (
            <div className="sim-notice" role="note">
              <span style={{ flex: 1 }}>
                <b>{t("sim.small.title")}</b>
                {t("sim.small.text")}
              </span>
              <button
                type="button"
                className="sim-btn"
                onClick={() => {
                  writeFlag(SMALL_NOTICE);
                  setNotice(false);
                }}
              >
                {t("sim.small.dismiss")}
              </button>
            </div>
          ) : null}
          <div className="sim-plate relative" ref={plate} data-tour="apparatus">
            <FigureViewport words={VIEW_WORDS}>{figure}</FigureViewport>
            {/* The apparatus is drawn by the browser: until it is, its loader stands in. */}
            {!drawn && (
              <span className="absolute inset-0 flex items-center justify-center overflow-hidden">
                <LogoLoader of={sim.id} size={260} label={t("sim.loading")} />
              </span>
            )}
            <div className="sim-plate-foot">
              <span>{sim.hint}</span>
              <span data-readout="">{sim.readout(shownState)}</span>
            </div>
          </div>
          <p className="sim-said" role="status" aria-live="polite">
            {said}
          </p>

          <div>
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
            <span className="sim-sr">{t("sim.legend.hint")}</span>
          </div>

          <div className="sim-time" role="group" aria-label={t("sim.time")} data-tour="time">
            <button
              type="button"
              className="sim-btn"
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? t("sim.time.play") : t("sim.time.pause")}
            </button>
            <span className="sim-muted" style={{ marginLeft: 6 }}>
              {t("sim.time.speed")}
            </span>
            {RATES.map((r) => (
              <button
                key={r.rate}
                type="button"
                className="sim-btn"
                aria-pressed={rate === r.rate}
                onClick={() => setRate(r.rate)}
              >
                {t(r.key)}
              </button>
            ))}
            <span className="sim-muted">{still ? t("sim.time.still") : sim.timeNote}</span>
          </div>

          <LiveGraph graph={graph} />

          <WalkPanel key={walkRun} walk={sim.walk} state={shownState} onCross={crossed} />
        </section>

        <aside
          className="sim-panel"
          aria-label={t("sim.panel")}
          data-folded={small && folded ? "" : undefined}
        >
          {small ? (
            <div ref={tabList} className="sim-tabs" role="tablist" aria-label={t("sim.panel.tabs")}>
              {SECTIONS.map((id) => (
                <button
                  key={id}
                  id={`sim-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  aria-controls={`sim-${id}`}
                  tabIndex={tab === id ? 0 : -1}
                  onClick={() => {
                    byKey.current = false;
                    if (tab === id) setFolded((f) => !f);
                    else {
                      setTab(id);
                      setFolded(false);
                    }
                  }}
                  onKeyDown={(e) => {
                    const at = SECTIONS.indexOf(id);
                    const to =
                      e.key === "ArrowRight"
                        ? (at + 1) % SECTIONS.length
                        : e.key === "ArrowLeft"
                          ? (at + SECTIONS.length - 1) % SECTIONS.length
                          : e.key === "Home"
                            ? 0
                            : e.key === "End"
                              ? SECTIONS.length - 1
                              : -1;
                    if (to < 0) return;
                    e.preventDefault();
                    byKey.current = true;
                    const next = SECTIONS[to]!;
                    setTab(next);
                    setFolded(false);
                    document.getElementById(`sim-tab-${next}`)?.focus({ preventScroll: true });
                  }}
                >
                  {/* The label and a hidden bold copy share one cell, so turning bold moves nothing. */}
                  <span className="sim-tab-label" data-text={t(TAB_LABEL[id])}>
                    <span>{t(TAB_LABEL[id])}</span>
                  </span>
                </button>
              ))}
              <span className="sim-tab-line" aria-hidden="true" data-line />
            </div>
          ) : null}
          <div className="sim-sheet-body">
            {section(
              "change",
              t("sim.panel.change"),
              sim.controls.map((c) =>
                c.kind === "number" ? (
                  <NumberField key={c.id} control={c} state={state} onChange={setState} />
                ) : c.kind === "choice" ? (
                  <ChoiceField key={c.id} control={c} state={state} onChange={setState} />
                ) : (
                  <div key={c.id} className="sim-ctl" data-control={c.id}>
                    <button
                      type="button"
                      className="sim-btn"
                      style={{ alignSelf: "flex-start" }}
                      onClick={() => act(c.id)}
                    >
                      {c.label}
                    </button>
                  </div>
                ),
              ),
            )}
            {section(
              "see",
              t("sim.panel.see"),
              <div className="sim-ctl" style={{ gap: 6 }}>
                {sim.layers.map((l) => (
                  <label key={l.id} className="sim-check">
                    <input
                      type="checkbox"
                      checked={Boolean(layers[l.id])}
                      onChange={(e) => {
                        const on = e.currentTarget.checked;
                        setLayers((all) => ({ ...all, [l.id]: on }));
                      }}
                    />
                    {l.label}
                  </label>
                ))}
              </div>,
            )}
            {section(
              "readings",
              t("sim.panel.readings"),
              <dl className="sim-readings">
                {readings.map((r) => (
                  <div key={r.id} style={{ display: "contents" }}>
                    <dt>{r.label}</dt>
                    <dd data-status={r.status ? "" : undefined} data-reading={r.id}>
                      {r.value}
                    </dd>
                  </div>
                ))}
              </dl>,
            )}
            {section(
              "try",
              t("sim.panel.try"),
              <>
                <ol className="sim-try">
                  {sim.prompts.map((p) => {
                    const done = found.has(p.id);
                    return (
                      <li key={p.id} data-found={done ? "" : undefined} data-prompt={p.id}>
                        {p.text}
                        {done ? (
                          <p role="status">
                            <span className="sim-found">{t("sim.try.found")}</span>{" "}
                            {p.why(shownState)}
                          </p>
                        ) : (
                          <span className="sim-sr"> {t("sim.try.open")}</span>
                        )}
                      </li>
                    );
                  })}
                  <li data-found={walkFound ? "" : undefined} data-prompt="walk">
                    {sim.walk.prompt.text}
                    {walkFound ? (
                      <p role="status">
                        <span className="sim-found">{t("sim.try.found")}</span> {walkFound}
                      </p>
                    ) : (
                      <span className="sim-sr"> {t("sim.try.open")}</span>
                    )}
                  </li>
                </ol>
                <p className="sim-muted" style={{ margin: "10px 0 0" }}>
                  {t("sim.try.note")}
                </p>
              </>,
            )}
            {section(
              "why",
              t("sim.panel.why"),
              <>
                <p className="sim-why">{sim.why}</p>
                {sim.related ? (
                  <p className="sim-why">
                    <Link
                      prefetch={false}
                      href={sim.related.href}
                      style={{ color: "var(--pa-text)" }}
                    >
                      {t("sim.related", { name: sim.related.name })}
                    </Link>
                  </p>
                ) : null}
              </>,
            )}
          </div>
        </aside>
      </div>
      {tourSeen === false && !touring ? (
        <div className="sim-offer" role="dialog" aria-label={t("sim.tour.label")}>
          <span>{t("sim.tour.offer")}</span>
          <span className="sim-row">
            <button
              type="button"
              className="sim-btn sim-btn-dark"
              onClick={() => {
                markTourSeen();
                setTouring(true);
              }}
            >
              {t("sim.tour.start")}
            </button>
            <button
              type="button"
              className="sim-link"
              onClick={() => {
                markTourSeen();
                showToast(t("sim.tour.done"));
              }}
            >
              {t("sim.tour.notNow")}
            </button>
          </span>
        </div>
      ) : null}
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
            const section = TOUR[i]?.section;
            if (section) {
              setTab(section);
              setFolded(false);
            }
          }}
          onClose={() => {
            setTouring(false);
            showToast(t("sim.tour.done"));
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
