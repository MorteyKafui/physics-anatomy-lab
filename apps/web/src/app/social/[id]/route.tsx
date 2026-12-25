import { topicHue } from "@pa/ui";

import { SIMULATIONS } from "../../_landing/simulations";
import { simulationWords } from "../../simulations/seo";
import { SITE_NAME } from "../../site";
import { socialCard } from "../../social-card";

const LIVE = SIMULATIONS.filter((s) => s.live);

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return LIVE.map(({ id }) => ({ id }));
}

/** Each simulation's social card, as each experiment has: its name, its line and its topic's colour. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { id: known, topic } = LIVE.find((s) => s.id === id)!;
  const { name, text } = simulationWords(known);
  return socialCard({ title: name, line: SITE_NAME, more: text, strip: [topicHue[topic]] });
}
