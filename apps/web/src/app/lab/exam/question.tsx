import { cn } from "@pa/ui";

import type { ExamPaper } from "./paper";

/** The question as it is printed: its heading line, what to find, and its numbered parts. */
export function Question({ paper, large = false }: { paper: ExamPaper; large?: boolean }) {
  const { meta, lead, parts } = paper.question;
  return (
    <>
      <p className="m-0 border-b-2 border-foreground pb-2.5 text-sm font-medium">{meta}</p>
      <h2
        className={cn(
          "m-0 font-display leading-tight font-bold text-balance",
          large ? "text-[clamp(26px,2.5vw,38px)]" : "text-xl",
        )}
      >
        {lead}
      </h2>
      <ol
        className={cn(
          "m-0 flex list-decimal flex-col gap-3 pl-[1.4em] text-soft marker:font-mono marker:text-foreground",
          large ? "text-[17px]" : "text-[15px] leading-normal",
        )}
      >
        {parts.map((p) => (
          <li key={p}>{p.replaceAll(" ⁄ ", "\u00a0⁄\u00a0")}</li>
        ))}
      </ol>
    </>
  );
}
