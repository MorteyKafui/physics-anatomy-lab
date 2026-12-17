// The step camera's keys (StepCamera board), shown under the bench when Keys is pressed.
import "@pa/i18n/camera-keys";

import { t } from "@pa/i18n";

const KEYS = [
  ["←", "lab.camera.keys.back"],
  ["→", "lab.camera.keys.next"],
  ["R", "lab.camera.keys.replay"],
  ["Space", "lab.camera.keys.pause"],
  ["0", "lab.camera.keys.fit"],
] as const;

export default function BenchKeys() {
  return (
    <div
      role="region"
      aria-label={t("figure.view.keys")}
      className="grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-1.5 border border-border bg-surface px-3.5 py-3 text-sm"
    >
      <span className="col-span-2 text-xs text-muted-foreground">{t("lab.camera.keys.title")}</span>
      {KEYS.map(([key, words]) => (
        <span key={key} className="contents">
          <kbd className="justify-self-start border border-border bg-background px-1.5 font-mono text-xs">
            {key}
          </kbd>
          <span>{t(words)}</span>
        </span>
      ))}
      <span className="col-span-2 text-xs text-muted-foreground">{t("lab.camera.keys.pan")}</span>
    </div>
  );
}
