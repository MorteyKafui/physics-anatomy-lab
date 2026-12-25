import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";
import type { Metadata } from "next";

import {
  SIMULATIONS,
  SIMULATIONS_HREF,
  simulationHref,
  type SimulationEntry,
} from "../_landing/simulations";
import { breadcrumbs, organization, pageMetadata, StructuredData } from "../seo";
import { absolute } from "../site";

type Id = SimulationEntry["id"];

/** A simulation's words, from its card on the Simulations page. */
export const simulationWords = (id: Id) => ({
  name: t(`sim.name.${id}` as MessageKey),
  text: t(`page.card.${id}.text` as MessageKey),
});

/** Its social card's path (social/[id]/route.tsx). */
export const simulationCard = (id: Id) => `/social/${id}`;

/** What a simulation's page tells a search engine or a link preview. */
export function simulationMetadata(id: Id): Metadata {
  const { name, text } = simulationWords(id);
  return pageMetadata({
    title: t("seo.simulation.title", { name }),
    description: text,
    path: simulationHref(id),
    card: { path: simulationCard(id), alt: `${name}. ${text}` },
  });
}

/** The page's `LearningResource`, beside the experiments' (experiments/seo.ts). */
export function simulationResource(id: Id) {
  const { name, text } = simulationWords(id);
  const { topic } = SIMULATIONS.find((s) => s.id === id)!;
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name,
    description: text,
    url: absolute(simulationHref(id)),
    image: absolute(`/simulations/${id}-card.webp`),
    learningResourceType: "Simulation",
    interactivityType: "active",
    educationalLevel: ["Senior high school (WASSCE)", "University"],
    about: t(`page.topic.${topic}` as MessageKey),
    inLanguage: "en-GB",
    isAccessibleForFree: true,
    provider: organization(),
  };
}

/** A simulation page's structured data: what it is, and that it is in the simulations. */
export function SimulationData({ id }: { id: Id }) {
  return (
    <>
      <StructuredData data={simulationResource(id)} />
      <StructuredData
        data={breadcrumbs([
          [t("page.title"), SIMULATIONS_HREF],
          [simulationWords(id).name, simulationHref(id)],
        ])}
      />
    </>
  );
}
