// The keys that work in the lab, in the help menu.
import "@pa/i18n/lab-keys";

import { t } from "@pa/i18n";

const KEYS = [
  ["←", "lab.keys.back"],
  ["→", "lab.keys.next"],
  ["C", "lab.keys.snapshot"],
  ["P", "lab.keys.pause"],
  ["+ −", "lab.keys.zoom"],
  ["0", "lab.keys.fit"],
] as const;

export default function BenchKeys() {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-1.5 px-3.5 pb-3.5 text-sm">
      {KEYS.map(([key, words]) => (
        <span key={key} className="contents">
          <kbd className="justify-self-start border border-border bg-background px-1.5 font-mono text-xs">
            {key}
          </kbd>
          <span>{t(words)}</span>
        </span>
      ))}
      <span className="col-span-2 text-xs text-muted-foreground">{t("lab.keys.pan")}</span>
    </div>
  );
}
