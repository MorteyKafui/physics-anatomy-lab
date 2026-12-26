// @pa/i18n: message files for on-screen text and spoken lines. English first; Twi, Ga and Ewe
// later (decision D10).
import { enGB, type MessageKey as SharedKey } from "./en-GB";
import type { enGBConvergingLens } from "./en-GB-converging-lens";
import type { enGBConvergingLensPages } from "./en-GB-converging-lens-pages";
import type { enGBCatalogue } from "./en-GB-catalogue";
import type { enGBPeople } from "./en-GB-people";
import type { enGBSeo } from "./en-GB-seo";
import type { enGBLanding } from "./en-GB-landing";
import type { enGBMethodOfMixtures } from "./en-GB-method-of-mixtures";
import type { enGBMethodOfMixturesPages } from "./en-GB-method-of-mixtures-pages";
import type { enGBMethodOfMixturesSolid } from "./en-GB-method-of-mixtures-solid";
import type { enGBMixturesShared } from "./en-GB-mixtures-shared";
import type { enGBMethodOfMixturesLater } from "./en-GB-method-of-mixtures-later";
import type { enGBMethodOfMixturesSolidLater } from "./en-GB-method-of-mixtures-solid-later";
import type { enGBMixturesDrill } from "./en-GB-mixtures-drill";
import type { enGBMixturesShelf } from "./en-GB-mixtures-shelf";
import type { enGBOhmsLaw } from "./en-GB-ohms-law";
import type { enGBOhmsLawPages } from "./en-GB-ohms-law-pages";
import type { enGBWhatIf } from "./en-GB-what-if";
import type { enGBDesk } from "./en-GB-desk";
import type { enGBExam } from "./en-GB-exam";
import type { enGBNotes } from "./en-GB-notes";
import type { enGBFix } from "./en-GB-fix";
import type { enGBRevision } from "./en-GB-revision";
import type { enGBLabKeys } from "./en-GB-lab-keys";
import type { enGBBenchLabels } from "./en-GB-bench-labels";
import type { enGBLesson } from "./en-GB-lesson";
import type { enGBLabRoom } from "./en-GB-lab-room";
import type { enGBLive } from "./en-GB-live";
import type { enGBSimulations } from "./en-GB-simulations";
import type { enGBTours } from "./en-GB-tours";

/** The words of the Introduction, the shared ones and each experiment's own (introduction/). */
type IntroductionWords =
  | typeof import("./introduction/shell").words
  | typeof import("./introduction/simple-pendulum").words
  | typeof import("./introduction/ohms-law").words
  | typeof import("./introduction/converging-lens").words
  | typeof import("./introduction/converging-lens-pins").words
  | typeof import("./introduction/method-of-mixtures").words
  | typeof import("./introduction/method-of-mixtures-solid").words;
/** Each simulation's own words (simulations/). A new simulation adds its line. */
type SimulationWords =
  | typeof import("./simulations/vibrating-string").words
  | typeof import("./simulations/resonance-tube").words
  | typeof import("./simulations/helmholtz-resonator").words
  | typeof import("./simulations/laser-and-slits").words
  | typeof import("./simulations/lenses").words
  | typeof import("./simulations/glass-and-prism").words
  | typeof import("./simulations/lamps").words
  | typeof import("./simulations/gas-syringe").words
  | typeof import("./simulations/mass-on-a-spring").words
  | typeof import("./simulations/projectile-launcher").words
  | typeof import("./simulations/trolley-on-a-ramp").words
  | typeof import("./simulations/collisions").words
  | typeof import("./simulations/metre-rule").words
  | typeof import("./simulations/doppler-effect").words
  | typeof import("./simulations/capacitor").words
  | typeof import("./simulations/circuit-bench").words
  | typeof import("./simulations/electric-field").words
  | typeof import("./simulations/force-on-a-wire").words
  | typeof import("./simulations/ac-circuit").words
  | typeof import("./simulations/light-from-hydrogen").words
  | typeof import("./simulations/electron-beam").words
  | typeof import("./simulations/radioactive-decay").words
  | typeof import("./simulations/photoelectric-effect").words
  | typeof import("./simulations/ice-to-steam").words
  | typeof import("./simulations/floating-and-sinking").words
  | typeof import("./simulations/magnet-and-coil").words
  | typeof import("./simulations/ripple-tank").words
  | typeof import("./simulations/planets-and-orbits").words;
/** Every key of a union of word lists. */
type KeysOf<T> = T extends unknown ? keyof T : never;

export { enGB };

/**
 * Every message key, the shared ones and each experiment's own. An experiment's messages are in
 * their own file, registered by importing its entry ("@pa/i18n/ohms-law") in that lab only, so
 * the other labs and the app shell do not download them.
 */
export type MessageKey =
  | SharedKey
  | keyof typeof enGBOhmsLaw
  | keyof typeof enGBOhmsLawPages
  | keyof typeof enGBConvergingLens
  | keyof typeof enGBConvergingLensPages
  | keyof typeof enGBMethodOfMixtures
  | keyof typeof enGBMethodOfMixturesPages
  | keyof typeof enGBMethodOfMixturesSolid
  | keyof typeof enGBMixturesShared
  | keyof typeof enGBMixturesShelf
  | keyof typeof enGBMixturesDrill
  | keyof typeof enGBMethodOfMixturesLater
  | keyof typeof enGBMethodOfMixturesSolidLater
  | keyof typeof enGBWhatIf
  | keyof typeof enGBDesk
  | keyof typeof enGBExam
  | keyof typeof enGBNotes
  | keyof typeof enGBFix
  | keyof typeof enGBRevision
  | keyof typeof enGBLabRoom
  | keyof typeof enGBLive
  | keyof typeof enGBLabKeys
  | keyof typeof enGBBenchLabels
  | keyof typeof enGBLesson
  | keyof typeof enGBLanding
  | keyof typeof enGBCatalogue
  | keyof typeof enGBPeople
  | keyof typeof enGBSeo
  | keyof typeof enGBSimulations
  | keyof typeof enGBTours
  | KeysOf<IntroductionWords>
  | KeysOf<SimulationWords>;

const messages: Record<string, string> = { ...enGB };

/** Register an experiment's messages. Called by its entry module, once. */
export function addMessages(more: Readonly<Record<string, string>>) {
  Object.assign(messages, more);
}

export type Params = Readonly<Record<string, string | number>>;

/**
 * The message for a key, with {placeholders} filled in. A missing placeholder is left visible as
 * {name}, so a gap shows up in testing rather than as an empty space.
 */
export function t(key: MessageKey, params: Params = {}): string {
  // An experiment's message whose file is not registered shows as its key, so it is seen.
  return (messages[key] ?? key).replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}

/** A finding or refusal key, which may or may not have a message yet. */
export function hasMessage(key: string): key is MessageKey {
  return key in messages;
}

/** Split a message into plain and **emphasised** runs, for rendering. */
export function emphasis(text: string): { text: string; strong: boolean }[] {
  return text
    .split(/(\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith("**") && part.endsWith("**")
        ? { text: part.slice(2, -2), strong: true }
        : { text: part, strong: false },
    );
}
