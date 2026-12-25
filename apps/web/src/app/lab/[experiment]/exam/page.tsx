import { t, type MessageKey } from "@pa/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BY_NAME, CATALOGUE } from "../../../experiments/catalogue";
import { ExamScreen } from "../../exam/screen";

// Every experiment's exam, from the catalogue: a new one gives only its paper (exam/papers).

export function generateStaticParams() {
  return CATALOGUE.map(({ id }) => ({ experiment: id }));
}

export const dynamicParams = false;

type Params = { params: Promise<{ experiment: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { experiment } = await params;
  const title = CATALOGUE.find((e) => e.id === experiment)?.title;
  return { title: `${t("exam.title")} · ${title} · Physics Anatomy` };
}

export default async function ExamPage({ params }: Params) {
  const { experiment } = await params;
  if (!CATALOGUE.some((e) => e.id === experiment)) notFound();
  const exams = BY_NAME.map((e) => ({
    id: e.id,
    name: t(`lab.switch.name.${e.id}` as MessageKey),
    topic: e.topic,
  }));
  return <ExamScreen id={experiment} exams={exams} />;
}
