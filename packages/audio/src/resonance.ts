/**
 * Sounds for the simulations (ADR 0049): a tuning fork, a plucked wire and a wire singing along
 * with a fork, synthesised in the browser with Web Audio, so they work offline and download
 * nothing. Each is a set of partials (sine waves that die away); the numbers that shape them (the
 * frequencies, how long each rings, how loud the wire answers) come from the physics model, which
 * the simulation passes in.
 */

export interface Partial {
  /** Hz. */
  readonly frequency: number;
  /** Its starting level, 0 to 1. */
  readonly gain: number;
  /** Time for it to fall to 1/e, s. */
  readonly decay: number;
}

/** The highest partial worth playing, Hz: above it, a small speaker and most ears hear nothing. */
export const HIGHEST_PARTIAL = 12000;

/**
 * A tuning fork struck on a rubber pad: its note, ringing for τ, and the brief metallic "clang"
 * of its first overtone, near 6.27 times the note (a fork's tines are cantilevers), gone in a
 * tenth of a second.
 */
export function forkPartials(frequency: number, tau: number): Partial[] {
  if (!(frequency > 0) || !(tau > 0)) return [];
  const partials: Partial[] = [{ frequency, gain: 0.5, decay: tau }];
  const clang = frequency * 6.267;
  if (clang < HIGHEST_PARTIAL) partials.push({ frequency: clang, gain: 0.08, decay: 0.09 });
  return partials;
}

/**
 * A wire plucked at fraction `at` of its length: harmonic n of f₁ starts in proportion to
 * |sin(nπa)| / n² (the triangle's modes) and rings for Q / (π fₙ), as each mode of the model does.
 * Plucked in the middle, the even harmonics are missing.
 */
export function pluckPartials(f1: number, q: number, at = 0.5, modes = 12): Partial[] {
  if (!(f1 > 0) || !(q > 0) || !(at > 0 && at < 1)) return [];
  const partials: Partial[] = [];
  for (let n = 1; n <= modes; n++) {
    const frequency = n * f1;
    if (frequency >= HIGHEST_PARTIAL) break;
    const gain = (0.6 * Math.abs(Math.sin(n * Math.PI * at))) / (n * n);
    if (gain < 1e-4) continue;
    partials.push({ frequency, gain, decay: q / (Math.PI * frequency) });
  }
  return partials;
}

/** A sound that plays now and can be turned up or down while it rings. */
export interface Ringing {
  /** Set how loudly it sounds from now, 0 to 1, smoothly. */
  level(value: number): void;
  stop(): void;
}

/** Play partials into a context, through one gain the caller can move. */
export function playPartials(
  ctx: BaseAudioContext,
  partials: readonly Partial[],
  volume: number,
  start = ctx.currentTime,
): Ringing {
  const master = ctx.createGain();
  master.gain.setValueAtTime(volume, start);
  master.connect(ctx.destination);
  const oscillators: OscillatorNode[] = [];
  for (const p of partials) {
    const longest = Math.min(p.decay * 7, 30);
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(p.frequency, start);
    const env = ctx.createGain();
    // A 4 ms attack (no click), then the exponential fall of a damped oscillator.
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(p.gain, start + 0.004);
    env.gain.setTargetAtTime(0, start + 0.004, p.decay);
    osc.connect(env).connect(master);
    osc.start(start);
    osc.stop(start + longest);
    oscillators.push(osc);
  }
  return {
    level(value) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(Math.max(0, value) * volume, now, 0.05);
    },
    stop() {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0, now, 0.02);
      for (const osc of oscillators) {
        try {
          osc.stop(now + 0.1);
        } catch {
          // Already stopped.
        }
      }
    },
  };
}

/** A steady note, such as a signal generator's, whose pitch and level can move while it sounds. */
export interface HeldTone extends Ringing {
  /** Glide to a new frequency, Hz. */
  frequency(value: number): void;
}

/**
 * Play a steady sine note for `seconds`, faded in and out, through one gain the caller can move:
 * a signal generator driving a loudspeaker.
 */
export function playHeldTone(
  ctx: BaseAudioContext,
  frequency: number,
  volume: number,
  seconds: number,
  start = ctx.currentTime,
): HeldTone {
  const master = ctx.createGain();
  master.gain.setValueAtTime(volume, start);
  master.connect(ctx.destination);
  const env = ctx.createGain();
  const end = start + Math.max(0.2, seconds);
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(0.5, start + 0.03);
  env.gain.setValueAtTime(0.5, end - 0.15);
  env.gain.linearRampToValueAtTime(0, end);
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(frequency, start);
  osc.connect(env).connect(master);
  osc.start(start);
  osc.stop(end + 0.05);
  let stopped = false;
  return {
    frequency(value) {
      if (stopped || !(value > 0)) return;
      osc.frequency.setTargetAtTime(value, ctx.currentTime, 0.03);
    },
    level(value) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(Math.max(0, value) * volume, now, 0.05);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0, now, 0.02);
      try {
        osc.stop(now + 0.1);
      } catch {
        // Already stopped.
      }
    },
  };
}

/**
 * The simulations' sound player. Its audio context is made on first use, which a browser allows
 * only after the visitor has pressed something; until then nothing plays.
 */
export function createSimSounds() {
  let ctx: AudioContext | undefined;
  const live = new Set<Ringing>();
  const context = () => {
    if (typeof window === "undefined" || typeof AudioContext === "undefined") return undefined;
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  };
  const play = (partials: readonly Partial[], volume: number): Ringing | undefined => {
    const c = context();
    if (!c || !partials.length || volume <= 0) return undefined;
    const ringing = playPartials(c, partials, volume);
    live.add(ringing);
    const longest = Math.max(...partials.map((p) => p.decay * 7));
    setTimeout(() => live.delete(ringing), Math.min(longest, 30) * 1000 + 200);
    return ringing;
  };
  /** A steady note for `seconds` (a signal generator), or undefined before the first press. */
  const hold = (frequency: number, volume: number, seconds: number): HeldTone | undefined => {
    const c = context();
    if (!c || !(frequency > 0) || volume < 0) return undefined;
    const tone = playHeldTone(c, frequency, volume, seconds);
    live.add(tone);
    setTimeout(() => live.delete(tone), Math.min(seconds, 30) * 1000 + 300);
    return tone;
  };
  return {
    play,
    hold,
    /** Silence everything that is ringing (sound turned off, the page left). */
    hush() {
      for (const ringing of live) ringing.stop();
      live.clear();
    },
  };
}
export type SimSounds = ReturnType<typeof createSimSounds>;
