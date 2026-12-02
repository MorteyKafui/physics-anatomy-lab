"use client";

import { useMemo, useSyncExternalStore } from "react";

import "./coach-stage.css";
import { Button } from "./stageshow-kit/controls/Button";
import { Roll } from "./stageshow-kit/motion/Roll";
import { States } from "./stageshow-kit/motion/States";
import { Popover } from "./stageshow-kit/motion/Popover";
import { Bar, Window } from "./stageshow-kit/window";
import { Stage, type LookTokens } from "./stageshow-kit/stage";
import type { Act } from "./stageshow-kit/act";
import { stillPage } from "./use-lite";

/** What the demo shows: every value comes from coachDemo() (the pendulum's model and the lab's rule). */
export interface CoachStageData {
  window: string;
  record: string;
  rows: { l: string; reading: string; t: string; T: string }[];
  slip: string;
  fixed: string;
  title: string;
  detail: string;
  /** Column heads; the two timings are written t₁/s and t₂/s in the component, as subscripts. */
  heads: { l: string; t: string; T: string };
}

type S = {
  /** The mean cell's text and whether it is being typed in. */
  val: string;
  edit: boolean;
  /** The lab has flagged the mean; the coach's note is open. */
  flagged: boolean;
  note: boolean;
  /** The corrected mean is recorded: T follows. */
  done: boolean;
};

/** Lite mode's signals are read once; the page does not listen for them changing. */
const noChange = () => () => {};

const initial: S = { val: "", edit: false, flagged: false, note: false, done: false };

/** Our tokens on the kit's names (AGENTS.md rule 3): square corners, the lab's dark window. */
const TOKENS: LookTokens = {
  "--ss-font": "var(--font-sans)",
  "--ss-mono": "var(--font-mono)",
  "--ss-radius-sm": "0px",
  "--ss-radius-md": "0px",
  "--ss-radius-lg": "0px",
  "--ss-radius-window": "0px",
  "--ss-radius-pill": "0px",
  "--ss-surface": "var(--pa-ink-850)",
  "--ss-chrome": "var(--pa-ink-900)",
  "--ss-raised": "var(--pa-ink-800)",
  "--ss-canvas": "var(--pa-ink-900)",
  "--ss-line": "var(--pa-line)",
  "--ss-line-faint": "var(--pa-line)",
  "--ss-text": "var(--pa-text-muted)",
  "--ss-text-strong": "var(--pa-text)",
  "--ss-text-faint": "var(--pa-text-faint)",
  "--ss-accent": "var(--pa-accent)",
  "--ss-accent-soft": "color-mix(in srgb, var(--pa-accent) 16%, transparent)",
  "--ss-accent-text": "var(--pa-ink-950)",
  "--ss-danger": "var(--pa-accent)",
  "--ss-danger-soft": "var(--pa-dash-chip-red-bg)",
  "--ss-success": "var(--pa-topic-measurement)",
  "--ss-success-soft": "var(--pa-dash-chip-green-bg)",
};

/** The demo's beats, timed for reading; the values are the demo data's. */
function scriptFor(slip: string, fixed: string) {
  return async function script(a: Act<S>) {
    await a.wait(800);
    a.mark("write");
    await a.move({ at: "mean", x: 0.7, y: 0.5 });
    await a.click({ at: "mean", x: 0.7, y: 0.5 });
    a.put({ edit: true, val: "" });
    await a.move({ at: "mean", x: -0.2, y: 1.6 }, { duration: 400 });
    await a.type("val", slip, { interval: 75 });
    await a.wait(350);
    a.mark("record");
    await a.move({ at: "record", x: 0.5, y: 0.5 });
    await a.click({ at: "record", x: 0.5, y: 0.5 });
    a.put({ edit: false, flagged: true, note: true });
    // Time to read the note: the lab's own sentence, a line or two.
    await a.wait(2600);
    a.mark("fix");
    await a.move({ at: "mean", x: 0.85, y: 0.5 });
    await a.click({ at: "mean", x: 0.85, y: 0.5 });
    a.put({ edit: true });
    await a.wait(250);
    // Only the missing place is typed: the rest of the mean stays as written.
    a.put({ val: fixed });
    await a.wait(400);
    await a.move({ at: "record", x: 0.5, y: 0.5 });
    await a.click({ at: "record", x: 0.5, y: 0.5 });
    a.put({ edit: false, flagged: false, done: true });
    await a.move({ at: "record", x: 0.4, y: 2.4 }, { duration: 500 });
    await a.wait(2600);
  };
}

/**
 * "Caught the moment it happens" (Main.dc.html), as a stageshow product shot of the lab's table:
 * the student writes the 0.800 m row's mean with too few places and records it, the coach's note
 * opens on that cell in the lab's own words, the student adds the missing place and records
 * again, and T follows. Plays once when seen; reduced motion and Lite mode show the payoff still.
 */
export function CoachStage({ data }: { data: CoachStageData }) {
  // The still first, on the server and in Lite mode; the script joins only on a page that moves.
  const moving = useSyncExternalStore(
    noChange,
    () => !stillPage(),
    () => false,
  );

  const script = useMemo(() => scriptFor(data.slip, data.fixed), [data.slip, data.fixed]);
  const poster = useMemo<S>(
    () => ({ val: data.fixed, edit: false, flagged: false, note: true, done: true }),
    [data.fixed],
  );

  const [first, second] = data.rows as [CoachStageData["rows"][0], CoachStageData["rows"][0]];

  return (
    <Stage<S>
      width={600}
      height={400}
      compact={{ below: 560, width: 358, height: 360 }}
      initial={initial}
      poster={poster}
      script={moving ? script : undefined}
      play="once"
      theme="dark"
      tokens={TOKENS}
      cursor={{ at: { x: 560, y: 360 } }}
      className="pa-coach"
    >
      {(s) => (
        <Window
          title={data.window}
          className="pa-coach-win"
          toolbar={
            <Button variant="primary" size="small" data-target="record" data-cursor="pointer">
              {data.record}
            </Button>
          }
        >
          <div className="pa-coach-body">
            <div className="pa-coach-row pa-coach-head">
              <span>{data.heads.l}</span>
              <span className="pa-coach-wide">
                t<sub>1</sub>/s
              </span>
              <span className="pa-coach-wide">
                t<sub>2</sub>/s
              </span>
              <span>{data.heads.t}</span>
              <span>{data.heads.T}</span>
            </div>
            <div className="pa-coach-row">
              <span>{first.l}</span>
              <span className="pa-coach-wide">{first.reading}</span>
              <span className="pa-coach-wide">{first.reading}</span>
              <span>{first.t}</span>
              <span>{first.T}</span>
            </div>
            <div className="pa-coach-row">
              <span>{second.l}</span>
              <span className="pa-coach-wide">{second.reading}</span>
              <span className="pa-coach-wide">{second.reading}</span>
              <span
                className="pa-coach-cell"
                data-target="mean"
                data-cursor="text"
                data-edit={s.edit || undefined}
                data-flagged={s.flagged || undefined}
                data-done={s.done || undefined}
              >
                <span className="pa-coach-ring" aria-hidden="true" />
                <span className="pa-coach-val">
                  {s.val}
                  {s.edit && <span className="pa-coach-caret" key={s.val} />}
                </span>
              </span>
              <span className="pa-coach-T">
                <Roll delay={250}>{s.done ? second.T : "…"}</Roll>
              </span>
            </div>
            <div className="pa-coach-row pa-coach-pending">
              <span>0.700</span>
              <Bar w={44} className="pa-coach-wide" />
              <Bar w={38} className="pa-coach-wide" />
              <Bar w={40} />
              <Bar w={34} />
            </div>
            <Popover show={s.note} origin="top right" className="pa-coach-note">
              <States
                value={s.done ? "fixed" : "open"}
                align="start"
                className="pa-coach-mark"
                states={{
                  open: <span className="pa-coach-dot" data-tone="open" />,
                  fixed: <span className="pa-coach-dot" data-tone="fixed" />,
                }}
              />
              <span>
                <b>{data.title}.</b> {data.detail}
              </span>
            </Popover>
          </div>
        </Window>
      )}
    </Stage>
  );
}
