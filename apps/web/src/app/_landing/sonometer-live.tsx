"use client";

import { createSimSounds, pluckPartials } from "@pa/audio";
import { SONOMETER_SETUP as FIGURE, SonometerFigure } from "@pa/apparatus/sonometer";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/sonometer.css";
import { useEffect, useRef } from "react";

const LAYERS = { enlarged: true, nodes: true, travelling: false, labels: false } as const;
const NO_LETTERS = {};
/** How loud a pluck is, 0 to 1: a note under the page, not over it. */
const VOLUME = 0.35;

/**
 * The live Anatomy sonometer from @pa/apparatus, loaded only when the landing's Simulations
 * section nears the screen (its drawing is a large module). The bridge follows `length`; each
 * pluck the slider asks for bumps `plucks`, which plucks the drawn wire and sounds its note with
 * the simulations' own synthesis. The first sound comes only from the visitor's own input.
 */
export default function SonometerLive({
  length,
  load,
  mu,
  frequency,
  plucks,
  still,
  label,
  onLength,
}: {
  length: number;
  load: number;
  mu: number;
  /** f₁ at this length, Hz, from @pa/physics. */
  frequency: number;
  plucks: number;
  still: boolean;
  label: string;
  onLength: (length: number) => void;
}) {
  const sounds = useRef<ReturnType<typeof createSimSounds> | null>(null);
  const heard = useRef(plucks);

  useEffect(() => {
    if (plucks === heard.current) return;
    heard.current = plucks;
    sounds.current ??= createSimSounds();
    sounds.current.play(pluckPartials(frequency, FIGURE.q), VOLUME);
  }, [plucks, frequency]);

  useEffect(() => () => sounds.current?.hush(), []);

  return (
    <div className="iso">
      <SonometerFigure
        mu={mu}
        load={load}
        length={length}
        fork={256}
        rate={0.001}
        paused={false}
        layers={LAYERS}
        pick={null}
        letters={NO_LETTERS}
        strikes={0}
        plucks={plucks}
        still={still}
        label={label}
        onLength={onLength}
        onStrike={() => {}}
      />
    </div>
  );
}
