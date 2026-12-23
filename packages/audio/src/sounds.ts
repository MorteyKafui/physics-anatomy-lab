/**
 * Lab sounds, synthesised in the browser with Web Audio, so they work offline and cost nothing to
 * download (master plan, "Lab sounds"; built on Physics Bench's synthesised sounds). Each sound is
 * a recipe of short tones or noise bursts; `playSound` turns a recipe into audio.
 */

export const LAB_SOUNDS = [
  "stopwatch",
  "beat",
  "swish",
  "slide",
  "tick",
  "plug",
  "screw",
  // The bench's own sounds (ADR 0063): what each thing is made of, and what the student does to it.
  "iron",
  "metal",
  "cork",
  "thread",
  "plastic",
  "jockey",
  "scrape",
  "fill",
  "pour",
  "empty",
  "splash",
  "stir",
  "lid",
  "balance",
] as const;
export type LabSound = (typeof LAB_SOUNDS)[number];

export interface Tone {
  /** A plain wave, or filtered noise for things that rush (a swish). */
  wave: "sine" | "square" | "triangle" | "noise";
  /** Hz; for noise, the centre of its band. */
  frequency: number;
  /** Where the pitch slides to by the end, Hz. */
  endFrequency?: number;
  /** When it starts after the sound begins, s. */
  delay: number;
  /** How long it lasts, s. */
  duration: number;
  /** How long it takes to reach its loudest, s; at once when it is not given. */
  attack?: number;
  /** Its loudest, 0 to 1, before the layer's volume. */
  gain: number;
}

/**
 * The glugs in moving water: each is a bubble, a short note that rises as it closes. They come at
 * uneven moments, and all of them climb or fall from `from` to `to` Hz: a cylinder sounds higher as
 * it fills, because the air left above the water is shorter.
 */
const bubbles = (n: number, from: number, to: number, start: number, end: number, gain: number) =>
  Array.from({ length: n }, (_, i): Tone => {
    const along = n > 1 ? i / (n - 1) : 0;
    // Uneven, but the same every time: a fixed pattern, not chance.
    const early = [0, 0.45, 0.15, 0.6, 0.3][i % 5]!;
    const pitch = (from + (to - from) * along) * [1, 1.18, 0.88, 1.07, 0.94][i % 5]!;
    return {
      wave: "sine",
      frequency: pitch,
      endFrequency: pitch * 1.35,
      delay: start + ((end - start) * (i + early)) / n,
      duration: 0.055,
      gain: gain * [1, 0.6, 0.85, 0.5, 0.75][i % 5]!,
    };
  });

export const SOUND_RECIPES: Readonly<Record<LabSound, readonly Tone[]>> = {
  // A digital stopwatch's button: a short, bright click.
  stopwatch: [
    { wave: "square", frequency: 2400, delay: 0, duration: 0.015, gain: 0.25 },
    { wave: "sine", frequency: 1200, delay: 0.004, duration: 0.03, gain: 0.2 },
  ],
  // The count-along's soft beat, under the spoken number.
  beat: [{ wave: "sine", frequency: 880, endFrequency: 660, delay: 0, duration: 0.09, gain: 0.3 }],
  // The bob rushing through the air at the bottom of its swing.
  swish: [
    { wave: "noise", frequency: 700, endFrequency: 350, delay: 0, duration: 0.28, gain: 0.12 },
  ],
  // An optical bench's saddle sliding along its iron bed: a low scrape, then the thumb screw set.
  slide: [
    { wave: "noise", frequency: 420, endFrequency: 300, delay: 0, duration: 0.18, gain: 0.1 },
    { wave: "triangle", frequency: 1600, delay: 0.17, duration: 0.02, gain: 0.12 },
  ],
  // A small part set a millimetre: the gauze in its guides, a pin in its cork.
  tick: [{ wave: "triangle", frequency: 2100, delay: 0, duration: 0.012, gain: 0.12 }],
  // A plug key's brass plug pushed home between its blocks, or pulled out: a dull knock, then
  // the metal's ring.
  plug: [
    { wave: "sine", frequency: 180, endFrequency: 120, delay: 0, duration: 0.07, gain: 0.3 },
    { wave: "triangle", frequency: 3200, delay: 0.004, duration: 0.03, gain: 0.1 },
  ],
  // A lead's spade screwed down on a terminal: two quick turns of the knurled cap.
  screw: [
    { wave: "noise", frequency: 2600, delay: 0, duration: 0.04, gain: 0.08 },
    { wave: "noise", frequency: 2900, delay: 0.07, duration: 0.04, gain: 0.08 },
    { wave: "triangle", frequency: 1400, delay: 0.12, duration: 0.015, gain: 0.1 },
  ],
  // The heavy cast-iron base set down on the bench: the bench's thud, and a dull ring in the iron.
  iron: [
    { wave: "sine", frequency: 95, endFrequency: 58, delay: 0, duration: 0.2, gain: 0.5 },
    { wave: "noise", frequency: 240, endFrequency: 120, delay: 0, duration: 0.07, gain: 0.3 },
    { wave: "triangle", frequency: 540, delay: 0.004, duration: 0.14, gain: 0.05 },
    { wave: "sine", frequency: 80, endFrequency: 60, delay: 0.09, duration: 0.08, gain: 0.16 },
  ],
  // A steel rod or a brass bob: a knock with a clear, short ring.
  metal: [
    { wave: "sine", frequency: 320, endFrequency: 220, delay: 0, duration: 0.05, gain: 0.22 },
    { wave: "sine", frequency: 1870, delay: 0.002, duration: 0.26, gain: 0.07 },
    { wave: "sine", frequency: 4310, delay: 0.002, duration: 0.14, gain: 0.03 },
  ],
  // Cork pushed into a jaw: soft, with a little squeak as it grips.
  cork: [
    { wave: "sine", frequency: 210, endFrequency: 150, delay: 0, duration: 0.07, gain: 0.22 },
    { wave: "noise", frequency: 900, endFrequency: 1300, delay: 0.03, duration: 0.07, gain: 0.06 },
  ],
  // Cotton thread drawn through the split.
  thread: [
    {
      wave: "noise",
      frequency: 3400,
      endFrequency: 4200,
      delay: 0,
      duration: 0.14,
      gain: 0.05,
      attack: 0.04,
    },
    { wave: "triangle", frequency: 900, delay: 0.14, duration: 0.015, gain: 0.06 },
  ],
  // A plastic case stood on the bench.
  plastic: [
    { wave: "sine", frequency: 420, endFrequency: 300, delay: 0, duration: 0.04, gain: 0.24 },
    { wave: "noise", frequency: 1500, delay: 0, duration: 0.02, gain: 0.12 },
    { wave: "sine", frequency: 380, endFrequency: 290, delay: 0.055, duration: 0.03, gain: 0.1 },
  ],
  // The jockey's knife edge touching the stretched wire: a tap, and the wire's faint ping.
  jockey: [
    { wave: "triangle", frequency: 2600, delay: 0, duration: 0.012, gain: 0.16 },
    { wave: "sine", frequency: 1180, delay: 0.004, duration: 0.22, gain: 0.05 },
    { wave: "sine", frequency: 2374, delay: 0.004, duration: 0.12, gain: 0.03 },
  ],
  // The jockey drawn along the wire: a thin, dry scrape.
  scrape: [
    {
      wave: "noise",
      frequency: 2700,
      endFrequency: 3300,
      delay: 0,
      duration: 0.16,
      gain: 0.17,
      attack: 0.02,
    },
    { wave: "noise", frequency: 5200, delay: 0, duration: 0.12, gain: 0.048 },
  ],
  // Water run into a vessel, its note rising as the vessel fills.
  fill: [
    {
      wave: "noise",
      frequency: 900,
      endFrequency: 1700,
      delay: 0,
      duration: 0.8,
      gain: 0.2,
      attack: 0.08,
    },
    {
      wave: "noise",
      frequency: 320,
      endFrequency: 520,
      delay: 0.03,
      duration: 0.7,
      gain: 0.15,
      attack: 0.1,
    },
    ...bubbles(9, 430, 860, 0.08, 0.72, 0.08),
  ],
  // Hot water poured from the beaker into the calorimeter, all at once.
  pour: [
    {
      wave: "noise",
      frequency: 1250,
      endFrequency: 700,
      delay: 0,
      duration: 1.1,
      gain: 0.24,
      attack: 0.06,
    },
    {
      wave: "noise",
      frequency: 380,
      endFrequency: 260,
      delay: 0.05,
      duration: 1,
      gain: 0.22,
      attack: 0.12,
    },
    ...bubbles(14, 380, 620, 0.1, 1, 0.1),
  ],
  // The calorimeter tipped out into the sink.
  empty: [
    {
      wave: "noise",
      frequency: 800,
      endFrequency: 300,
      delay: 0,
      duration: 0.9,
      gain: 0.26,
      attack: 0.03,
    },
    ...bubbles(10, 520, 240, 0.05, 0.85, 0.11),
  ],
  // The hot solid let into the water on its thread: a plop, the water closing, a knock on the can.
  splash: [
    { wave: "sine", frequency: 260, endFrequency: 620, delay: 0, duration: 0.09, gain: 0.26 },
    { wave: "noise", frequency: 1900, endFrequency: 900, delay: 0.02, duration: 0.3, gain: 0.12 },
    ...bubbles(5, 640, 900, 0.1, 0.42, 0.07),
    { wave: "sine", frequency: 1420, delay: 0.3, duration: 0.12, gain: 0.05 },
  ],
  // The copper stirrer's ring lifted and lowered once: water moving, a touch on the can's floor.
  stir: [
    {
      wave: "noise",
      frequency: 520,
      endFrequency: 820,
      delay: 0,
      duration: 0.22,
      gain: 0.19,
      attack: 0.07,
    },
    {
      wave: "noise",
      frequency: 820,
      endFrequency: 480,
      delay: 0.22,
      duration: 0.24,
      gain: 0.19,
      attack: 0.07,
    },
    { wave: "sine", frequency: 1650, delay: 0.42, duration: 0.09, gain: 0.05 },
  ],
  // The wooden lid put on the can, or lifted off: a hollow knock, settling.
  lid: [
    { wave: "sine", frequency: 250, endFrequency: 190, delay: 0, duration: 0.09, gain: 0.32 },
    { wave: "noise", frequency: 700, delay: 0, duration: 0.025, gain: 0.14 },
    { wave: "sine", frequency: 280, endFrequency: 220, delay: 0.08, duration: 0.05, gain: 0.12 },
  ],
  // Something set on the balance's steel pan, and the balance's beep when it has settled.
  balance: [
    { wave: "sine", frequency: 300, endFrequency: 210, delay: 0, duration: 0.06, gain: 0.24 },
    { wave: "sine", frequency: 2240, delay: 0.002, duration: 0.16, gain: 0.04 },
    { wave: "square", frequency: 2050, delay: 0.42, duration: 0.05, gain: 0.05 },
  ],
};

/** The same sound is not started again within this long, s. */
const SAME_AGAIN = 0.25;

/** How long a sound lasts, s. */
export const soundLength = (sound: LabSound) =>
  Math.max(...SOUND_RECIPES[sound].map((t) => t.delay + t.duration));

const noise = new WeakMap<BaseAudioContext, AudioBuffer>();
/** A second of white noise, made once and shared by every noise tone; a longer tone repeats it. */
function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const made = noise.get(ctx);
  if (made) return made;
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  noise.set(ctx, buffer);
  return buffer;
}

/** Play a lab sound now (or `at` the context's time), at a volume from 0 to 1. */
export function playSound(ctx: BaseAudioContext, sound: LabSound, volume: number, at?: number) {
  if (volume <= 0) return;
  const start = at ?? ctx.currentTime;
  for (const tone of SOUND_RECIPES[sound]) {
    const t0 = start + tone.delay;
    const t1 = t0 + tone.duration;
    const gain = ctx.createGain();
    // A fast attack and a smooth fall, so nothing clicks but the click.
    gain.gain.setValueAtTime(0, t0);
    const attack = Math.min(tone.attack ?? 0.005, tone.duration / 4);
    gain.gain.linearRampToValueAtTime(tone.gain * volume, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    gain.connect(ctx.destination);
    if (tone.wave === "noise") {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(ctx);
      src.loop = tone.duration > 1;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.setValueAtTime(tone.frequency, t0);
      if (tone.endFrequency) band.frequency.exponentialRampToValueAtTime(tone.endFrequency, t1);
      src.connect(band).connect(gain);
      src.start(t0);
      src.stop(t1);
    } else {
      const osc = ctx.createOscillator();
      osc.type = tone.wave;
      osc.frequency.setValueAtTime(tone.frequency, t0);
      if (tone.endFrequency) osc.frequency.exponentialRampToValueAtTime(tone.endFrequency, t1);
      osc.connect(gain);
      osc.start(t0);
      osc.stop(t1);
    }
  }
}

/**
 * The lab's sound player. Its audio context is made on first use, which a browser allows only
 * after the student has pressed something (turning sound on does it).
 */
export function createLabSounds() {
  let ctx: AudioContext | undefined;
  const last = new Map<LabSound, number>();
  return {
    play(sound: LabSound, volume: number) {
      if (typeof window === "undefined" || typeof AudioContext === "undefined") return;
      ctx ??= new AudioContext();
      // A slider or a held key makes many small changes: one sound for a run of them, not a rattle.
      const now = ctx.currentTime;
      const since = now - (last.get(sound) ?? -Infinity);
      if (since < Math.min(SAME_AGAIN, soundLength(sound))) return;
      last.set(sound, now);
      if (ctx.state === "suspended") void ctx.resume();
      playSound(ctx, sound, volume);
    },
  };
}
