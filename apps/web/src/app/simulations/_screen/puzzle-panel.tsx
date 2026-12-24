"use client";

import { t } from "@pa/i18n";
import { useEffect, useId, useRef, useState } from "react";

import type { RunClock } from "./clock";
import { readTyped, shown } from "./logic";
import {
  hintAfter,
  isRight,
  type AimPuzzle,
  type GuessPuzzle,
  type HiddenPuzzle,
  type MatchPuzzle,
  type Puzzle,
} from "./puzzle";

/**
 * The heading takes focus as the puzzle opens, so a keyboard or a screen reader starts there, and the
 * card comes to the top of the panel, clear of the stage held over it on a phone.
 */
const takeFocus = (el: HTMLElement | null) => {
  el?.focus({ preventScroll: true });
  el?.closest("section")?.scrollIntoView({ block: "start" });
};

function Hidden<S>({
  puzzle: p,
  state,
  onDone,
  onAgain,
}: {
  puzzle: HiddenPuzzle<S>;
  state: S;
  onDone: () => void;
  onAgain: () => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const [tries, setTries] = useState(0);
  const [said, setSaid] = useState<string | null>(null);
  const [done, setDone] = useState<{ right: boolean; answer: string; why: string } | null>(null);
  const finish = (right: boolean) => {
    setDone({ right, answer: `${shown(p.answer(state), p.spec)} ${p.unit}`, why: p.why(state) });
    onDone();
  };
  const check = () => {
    const value = readTyped(draft, p.spec);
    if (value === undefined) {
      setSaid(t("sim.puzzle.number"));
      return;
    }
    if (isRight(value, p.answer(state), p.within)) {
      finish(true);
      return;
    }
    setTries(tries + 1);
    setSaid(
      t("sim.puzzle.notYet", {
        said: `${shown(value, p.spec)} ${p.unit}`,
        hint: hintAfter(p.hints, tries + 1)!,
      }),
    );
  };
  return (
    <>
      {!done && (
        <form
          className="sim-answer"
          onSubmit={(e) => {
            e.preventDefault();
            check();
          }}
        >
          <label className="sim-lab" htmlFor={id}>
            {p.label}
          </label>
          <span className="sim-row">
            <span className="sim-box">
              <input
                id={id}
                className="sim-num"
                inputMode="decimal"
                autoComplete="off"
                value={draft}
                onChange={(e) => setDraft(e.currentTarget.value)}
              />
              <span aria-label={p.unitName}>{p.unit}</span>
            </span>
            <button type="submit" className="sim-act" data-main="">
              {t("sim.puzzle.check")}
            </button>
          </span>
        </form>
      )}
      <p role="status" data-puzzle-said="" data-right={done?.right ? "" : undefined}>
        {done ? (
          <>
            <b>{t(done.right ? "sim.puzzle.yes" : "sim.puzzle.shown", { answer: done.answer })}</b>{" "}
            {done.why}
          </>
        ) : (
          said
        )}
      </p>
      {done ? (
        <button type="button" className="sim-act" onClick={onAgain}>
          {t("sim.puzzle.again")}
        </button>
      ) : (
        <button type="button" className="sim-link" onClick={() => finish(false)}>
          {t("sim.puzzle.show")}
        </button>
      )}
    </>
  );
}

function Guess<S>({
  puzzle: p,
  onSee,
}: {
  puzzle: GuessPuzzle<S>;
  onSee: (to: S, go: boolean) => void;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  return (
    <>
      <div className="sim-guess" role="group" aria-label={t("sim.puzzle.guess")}>
        {p.options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={o.id === guess}
            disabled={guess !== null && o.id !== guess}
            onClick={() => {
              if (guess !== null) return;
              setGuess(o.id);
              onSee(p.to, Boolean(p.go));
            }}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p role="status" data-puzzle-said="" data-right={guess === p.right ? "" : undefined}>
        {guess && (
          <>
            <b>{t(guess === p.right ? "sim.puzzle.asGuessed" : "sim.puzzle.notGuessed")}</b> {p.why}
          </>
        )}
      </p>
    </>
  );
}

/** How much of a run that has no end of its own must be seen before it is judged. */
const ENOUGH = 0.6;

function Match<S>({
  puzzle: p,
  state,
  target,
  clock,
  span,
  onSee,
  onAgain,
}: {
  puzzle: MatchPuzzle<S>;
  state: S;
  target: S;
  clock: RunClock;
  span: number;
  onSee: (to: S, go: boolean) => void;
  onAgain: () => void;
}) {
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState<"right" | "shown" | null>(null);
  const now = useRef({ state, done });
  useEffect(() => {
    now.current = { state, done };
  });
  // Each run is judged once, when it is over: the visitor sees the two lines before being told.
  useEffect(() => {
    let judged = false;
    return clock.hear(() => {
      if (clock.mode === "held") judged = false;
      else if (!judged && (clock.over || clock.reached >= ENOUGH * span)) {
        judged = true;
        if (now.current.done) return;
        if (p.near(now.current.state, target)) setDone("right");
        else setTries((n) => n + 1);
      }
    });
  }, [clock, p, span, target]);
  return (
    <>
      {!done && <p className="sim-muted">{t("sim.puzzle.match")}</p>}
      <p role="status" data-puzzle-said="" data-right={done === "right" ? "" : undefined}>
        {done ? (
          <>
            <b>{t(done === "right" ? "sim.puzzle.matched" : "sim.puzzle.matchShown")}</b>{" "}
            {p.why(target)}
          </>
        ) : tries ? (
          t("sim.puzzle.notMatched", { hint: hintAfter(p.hints, tries)! })
        ) : null}
      </p>
      {done ? (
        <button type="button" className="sim-act" onClick={onAgain}>
          {t("sim.puzzle.again")}
        </button>
      ) : (
        <button
          type="button"
          className="sim-link"
          onClick={() => {
            setDone("shown");
            onSee(target, true);
          }}
        >
          {t("sim.puzzle.show")}
        </button>
      )}
    </>
  );
}

function Aim<S>({
  puzzle: p,
  state,
  secret,
  clock,
  onDone,
  onAgain,
  onSee,
}: {
  puzzle: AimPuzzle<S>;
  state: S;
  secret: number;
  clock: RunClock;
  onDone: () => void;
  onAgain: () => void;
  onSee: (to: S, go: boolean) => void;
}) {
  const [tries, setTries] = useState(0);
  const [missed, setMissed] = useState("");
  const [done, setDone] = useState<{ right: boolean; why: string } | null>(null);
  const now = useRef({ state, done, onDone });
  useEffect(() => {
    now.current = { state, done, onDone };
  });
  // Each run is judged once, when it is over.
  useEffect(() => {
    let judged = false;
    return clock.hear(() => {
      if (!clock.over) judged = false;
      else if (!judged) {
        judged = true;
        const { state: s, done: already, onDone: found } = now.current;
        if (already) return;
        if (p.hits(s)) {
          setDone({ right: true, why: p.why(s) });
          found();
        } else {
          setMissed(p.missed(s));
          setTries((n) => n + 1);
        }
      }
    });
  }, [clock, p]);
  return (
    <>
      <p role="status" data-puzzle-said="" data-right={done?.right ? "" : undefined}>
        {done ? (
          <>
            <b>{t(done.right ? "sim.puzzle.hit" : "sim.puzzle.matchShown")}</b> {done.why}
          </>
        ) : tries ? (
          `${missed} ${hintAfter(p.hints, tries)!}`
        ) : null}
      </p>
      {done ? (
        <button type="button" className="sim-act" onClick={onAgain}>
          {t("sim.puzzle.again")}
        </button>
      ) : (
        <button
          type="button"
          className="sim-link"
          onClick={() => {
            const to = p.answer(secret);
            setDone({ right: false, why: p.why(to) });
            onDone();
            onSee(to, true);
          }}
        >
          {t("sim.puzzle.show")}
        </button>
      )}
    </>
  );
}

/** One puzzle, in the place of "Try this" while it lasts (ADR 0071). */
export function PuzzlePanel<S>({
  puzzle,
  state,
  target,
  secret,
  clock,
  span,
  onDone,
  onAgain,
  onSee,
  onLeave,
}: {
  puzzle: Puzzle<S>;
  state: S;
  /** The set-up whose graph is given, for a puzzle that gives one. */
  target: S | undefined;
  /** What was taken by chance, for a puzzle that takes something. */
  secret: number | undefined;
  clock: RunClock;
  /** Seconds across the graph. */
  span: number;
  /** The hidden value is out: what was put away comes back. */
  onDone: () => void;
  onAgain: () => void;
  /** Sets the bench to an answer, and lets it go if that is what shows it. */
  onSee: (to: S, go: boolean) => void;
  onLeave: () => void;
}) {
  const id = useId();
  return (
    <section className="sim-try sim-puzzle" aria-labelledby={id} data-puzzle={puzzle.id}>
      <h3 id={id} ref={takeFocus} tabIndex={-1}>
        {puzzle.name}
      </h3>
      <p>{puzzle.ask}</p>
      {puzzle.kind === "hidden" ? (
        <Hidden puzzle={puzzle} state={state} onDone={onDone} onAgain={onAgain} />
      ) : puzzle.kind === "guess" ? (
        <Guess puzzle={puzzle} onSee={onSee} />
      ) : puzzle.kind === "aim" ? (
        <Aim
          puzzle={puzzle}
          state={state}
          secret={secret!}
          clock={clock}
          onDone={onDone}
          onAgain={onAgain}
          onSee={onSee}
        />
      ) : (
        <Match
          puzzle={puzzle}
          state={state}
          target={target!}
          clock={clock}
          span={span}
          onSee={onSee}
          onAgain={onAgain}
        />
      )}
      <button type="button" className="sim-link" onClick={onLeave}>
        {t("sim.puzzle.leave")}
      </button>
    </section>
  );
}
