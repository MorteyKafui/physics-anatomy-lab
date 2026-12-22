import { EXAM_MINUTES, EXAM_PARTS } from "@pa/experiments";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/exam";
import { cn } from "@pa/ui";

/** How the hour is split (the guide's own minutes), each part as wide as it is long. */
export function Hour() {
  return (
    <div role="group" aria-label={t("exam.split")}>
      <span className="sr-only">{t("exam.minutes", { n: EXAM_MINUTES })}</span>
      <ol className="m-0 flex list-none flex-wrap gap-[3px] p-0 sm:flex-nowrap">
        {EXAM_PARTS.map((p) => (
          <li
            key={p.id}
            style={{ flex: `${Math.max(p.minutes, 7)} 1 0` }}
            className={cn(
              "flex min-h-[92px] min-w-[21%] flex-col justify-between gap-3 px-2 py-2.5 text-[13px] leading-tight text-soft sm:min-w-0",
              p.id === "performing" ? "bg-accent-wash" : "bg-raised",
            )}
          >
            <span className="font-mono text-xl font-medium text-foreground">{p.minutes}</span>
            <span>{t(`exam.hour.${p.id}` as MessageKey)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
