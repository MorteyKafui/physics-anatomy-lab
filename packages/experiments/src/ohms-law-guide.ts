import type { Finding } from "@pa/analysis";

import { correctBench, ohmsLaw, trueReadings, type OhmsLawWorld } from "./ohms-law";
import { CORRECT_LEADS, netsOf, type Lead, type Terminal } from "./ohms-law-wiring";

/**
 * The coach that unsticks, for Ohm's law (Phase 8): each lead is judged the moment it is joined,
 * against the circuit diagram's nets, so a wrong one is marked at once with its reason; the next
 * lead to join is known, so the coach can light it, show it and, after two tries, join it; and the
 * readings are taken in the question's order, one table row each.
 */

/** What is wrong with one lead, judged on its own against the diagram. */
export const LEAD_MISTAKES = [
  "short-circuit",
  "ammeter-reversed",
  "voltmeter-reversed",
  "ammeter-across-cell",
  "voltmeter-in-series",
  "voltmeter-across-resistor",
  "jockey-to-q",
  "not-in-diagram",
] as const;
export type LeadMistake = (typeof LEAD_MISTAKES)[number];

const WANT = netsOf(CORRECT_LEADS);
const inNet = (t: Terminal, of: Terminal) => WANT(t) === WANT(of);

/** Undefined for a lead the circuit diagram has (net-wise), else the mistake it makes. */
export function checkLead([a, b]: Lead): LeadMistake | undefined {
  if (WANT(a) === WANT(b)) return undefined;
  const pair = (x: Terminal, y: Terminal) => (a === x && b === y) || (a === y && b === x);
  const end = (t: Terminal, test: (other: Terminal) => boolean) =>
    (a === t && test(b)) || (b === t && test(a));
  if (pair("jockey", "wire.Q")) return "jockey-to-q";
  if (end("A+", (o) => inNet(o, "A-")) || end("A-", (o) => inNet(o, "A+")))
    return "ammeter-reversed";
  if (end("V+", (o) => inNet(o, "V-")) || end("V-", (o) => inNet(o, "V+")))
    return "voltmeter-reversed";
  const ammeter = (t: Terminal) => t === "A+" || t === "A-";
  const voltmeter = (t: Terminal) => t === "V+" || t === "V-";
  const cellSide = (t: Terminal) => inNet(t, "cell+") || inNet(t, "cell-");
  if ((ammeter(a) && cellSide(b)) || (ammeter(b) && cellSide(a))) return "ammeter-across-cell";
  if (end("V-", (o) => inNet(o, "R.2")) || end("V+", (o) => inNet(o, "R.2")))
    return "voltmeter-across-resistor";
  if ((voltmeter(a) && !cellSide(b)) || (voltmeter(b) && !cellSide(a)))
    return "voltmeter-in-series";
  // Joining the cell's + side straight to its − side, round everything else.
  if ((inNet(a, "cell+") && inNet(b, "cell-")) || (inNet(a, "cell-") && inNet(b, "cell+")))
    return "short-circuit";
  return "not-in-diagram";
}

/** The leads on the bench that the diagram does not have. */
export const wrongLeadsOf = (leads: readonly Lead[]): Lead[] =>
  leads.filter((l) => checkLead(l) !== undefined);

/**
 * The next of the diagram's leads still to join, in the order the build checklist lists them, or
 * undefined when every one is joined (through any route of right leads).
 */
export function nextLead(leads: readonly Lead[]): Lead | undefined {
  const right = leads.filter((l) => checkLead(l) === undefined);
  const net = netsOf(right);
  return CORRECT_LEADS.find(([a, b]) => net(a) !== net(b));
}

/**
 * The right lead to put in place of a wrong one: the diagram's lead from one of its terminals that
 * is not joined yet (from the end they started at, first), so "Show me" points at what the
 * student meant to do; else the next lead.
 */
export function rightLeadFor(wrong: Lead, leads: readonly Lead[]): Lead | undefined {
  const right = leads.filter((l) => checkLead(l) === undefined);
  const net = netsOf(right);
  const open = CORRECT_LEADS.filter(([a, b]) => net(a) !== net(b));
  // The end the student started from first: they meant to join that terminal somewhere.
  return (
    open.find((l) => l.includes(wrong[0])) ?? open.find((l) => l.includes(wrong[1])) ?? open[0]
  );
}

// Written as `key: "…"` so the message-file test finds every key the coach can raise.
const KEY: Record<LeadMistake, { key: string }> = {
  "short-circuit": { key: "findings.ohmsLaw.lead.shortCircuit" },
  "ammeter-reversed": { key: "findings.ohmsLaw.ammeterReversed" },
  "voltmeter-reversed": { key: "findings.ohmsLaw.voltmeterReversed" },
  "ammeter-across-cell": { key: "findings.ohmsLaw.lead.ammeterAcrossCell" },
  "voltmeter-in-series": { key: "findings.ohmsLaw.lead.voltmeterInSeries" },
  "voltmeter-across-resistor": { key: "findings.ohmsLaw.voltmeterAcrossResistor" },
  "jockey-to-q": { key: "findings.ohmsLaw.jockeyToQ" },
  "not-in-diagram": { key: "findings.ohmsLaw.lead.notInDiagram" },
};

/** The coach's finding for a wrong lead, raised the moment it is joined. */
export function leadFinding(lead: Lead, mistake: LeadMistake): Finding {
  return {
    rule: "ohms-law-wrong-lead",
    severity: "error",
    skill: "apparatus",
    key: KEY[mistake].key,
    params: { from: lead[0], to: lead[1] },
  };
}

/** A reading's place in the plan: the jockey off the wire, or a position the question sets. */
export type PlannedReading = "none" | number;

/**
 * The readings the question asks for, in order, as the book takes them: off the wire, then PJ
 * increasing; then the second set, PJ decreasing, ending off the wire. Each place is read twice,
 * for the table's two readings of I and V and their means (the rubric marks the means).
 */
export const OHMS_LAW_READING_PLAN: readonly PlannedReading[] = [
  "none",
  ...ohmsLaw.jockeyPositions,
  ...[...ohmsLaw.jockeyPositions].reverse(),
  "none",
];

/** Where the plan's first set ends: from here on the coach is asking for the second set. */
export const OHMS_LAW_SECOND_SET = 1 + ohmsLaw.jockeyPositions.length;

/**
 * The next reading's place in the plan, given the jockey positions (m, 0 for none) already read,
 * or undefined when all are in. Each reading taken fills the first place in the plan that is still
 * open for it, so a reading taken out of order still counts.
 */
export function nextOhmsLawPlace(taken: readonly number[]): number | undefined {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.0005;
  const left = [...taken];
  for (const [i, p] of OHMS_LAW_READING_PLAN.entries()) {
    const k = left.findIndex((x) => (p === "none" ? x === 0 : near(x, p)));
    if (k < 0) return i;
    left.splice(k, 1);
  }
  return undefined;
}

/** The next reading to take, given the jockey positions (m, 0 for none) already read, or undefined when all are in. */
export function nextOhmsLawReading(taken: readonly number[]): PlannedReading | undefined {
  const i = nextOhmsLawPlace(taken);
  return i === undefined ? undefined : OHMS_LAW_READING_PLAN[i];
}

/**
 * Meter readings to practise on before the first real one (the skill drill): what the ammeter and
 * voltmeter read on this bench, from its own model, at each place the question sets, to each
 * meter's least count.
 */
export function meterDrillReadings(world: OhmsLawWorld): { current: number; voltage: number }[] {
  const to = (v: number, r: number) => Number((Math.round(v / r) * r).toFixed(placesOf(r)));
  return ohmsLaw.jockeyPositions.flatMap((pj) => {
    const r = trueReadings(world, correctBench(pj));
    return r.ok
      ? [
          {
            current: to(r.current, world.ammeter.resolution),
            voltage: to(r.voltage, world.voltmeter.resolution),
          },
        ]
      : [];
  });
}

/** Decimal places a least count is written to (0.02 A to 2, 0.05 V to 2). */
export const placesOf = (resolution: number) =>
  Math.max(0, Math.ceil(-Math.log10(resolution) - 1e-9));

export type DialCheck = "right" | "short" | "wrong" | "empty";

/**
 * A reading of a meter's dial: right when it is the needle's value to the least count; "short"
 * when it is that value written to fewer places (1.9 for 1.90: the last place is the least
 * count, and leaving it off says the reading is less precise than it is); otherwise wrong.
 */
export function checkDialReading(answer: string, shown: number, resolution: number): DialCheck {
  if (!answer.trim()) return "empty";
  const m = answer.replace(",", ".").match(/-?\d+(?:\.(\d+))?/);
  if (!m) return "wrong";
  const value = Number(m[0]);
  const places = m[1]?.length ?? 0;
  const close = Math.abs(value - shown) < resolution / 2 + 1e-9;
  if (close && places >= placesOf(resolution)) return "right";
  if (places < placesOf(resolution) && Math.abs(value - shown) < 10 ** -places / 2 + 1e-9)
    return "short";
  return "wrong";
}
