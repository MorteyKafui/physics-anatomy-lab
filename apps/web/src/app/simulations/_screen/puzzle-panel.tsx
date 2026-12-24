"use client";

import { t } from "@pa/i18n";
import { useId, useState } from "react";

import { readTyped, shown } from "./logic";
import { hintAfter, isRight, type GuessPuzzle, type HiddenPuzzle, type Puzzle } from "./puzzle";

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

function Guess<S>({ puzzle: p, onSee }: { puzzle: GuessPuzzle<S>; onSee: (to: S) => void }) {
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
              onSee(p.to);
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

/** One puzzle, in the place of "Try this" while it lasts (ADR 0071). */
export function PuzzlePanel<S>({
  puzzle,
  state,
  onDone,
  onAgain,
  onSee,
  onLeave,
}: {
  puzzle: Puzzle<S>;
  state: S;
  /** The hidden value is out: what was put away comes back. */
  onDone: () => void;
  onAgain: () => void;
  onSee: (to: S) => void;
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
      ) : (
        <Guess puzzle={puzzle} onSee={onSee} />
      )}
      <button type="button" className="sim-link" onClick={onLeave}>
        {t("sim.puzzle.leave")}
      </button>
    </section>
  );
}
