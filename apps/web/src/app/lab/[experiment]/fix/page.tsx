import { simplePendulum } from "@pa/experiments";
import { t } from "@pa/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FixScreen } from "../../fix/screen";

const BUILT = [simplePendulum.id] as const;

export function generateStaticParams() {
  return BUILT.map((experiment) => ({ experiment }));
}

export const dynamicParams = false;

export const metadata: Metadata = {
  title: `${t("lab.help.fix")} · ${t("experiments.simple-pendulum.title")} · Physics Anatomy`,
};

/** Fix the experiment (FixExperiment board): practice, offline, not marked. */
export default async function FixPage({ params }: { params: Promise<{ experiment: string }> }) {
  const { experiment } = await params;
  if (!(BUILT as readonly string[]).includes(experiment)) notFound();
  return <FixScreen experiment={experiment} practical={t("experiments.simple-pendulum.title")} />;
}
