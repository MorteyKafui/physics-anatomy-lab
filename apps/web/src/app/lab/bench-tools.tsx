"use client";
// The bench's own toggles, docked in its corner, the same in every experiment.
import { t } from "@pa/i18n";
import { Button } from "@pa/ui/components/button";
import { Tip } from "@pa/ui/components/tip";
import { LayersIcon, SearchIcon } from "@pa/ui/icons";

/** Quiet, over the bench; plainly on when pressed. */
export const DOCKED =
  "border-border bg-background/90 backdrop-blur-sm hover:bg-raised aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background dark:bg-background/90 dark:aria-pressed:bg-foreground";

/** Shows or hides the names of the parts on the bench. */
export function LabelsButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <Tip side="top" name={t("lab.playback.labels")} does={t("lab.tip.labels")}>
      <Button
        variant="outline"
        size="icon"
        className={DOCKED}
        aria-label={t("lab.playback.labels")}
        aria-pressed={on}
        onClick={onToggle}
      >
        <LayersIcon />
      </Button>
    </Tip>
  );
}

/** Turns the magnifier on or off. */
export function MagnifierButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <Tip side="top" name={t("lab.magnifier.label")} does={t("lab.tip.magnifier")} keys="M">
      <Button
        variant="outline"
        size="icon"
        className={DOCKED}
        aria-label={t("lab.magnifier.label")}
        aria-pressed={on}
        aria-keyshortcuts="M"
        onClick={onToggle}
      >
        <SearchIcon />
      </Button>
    </Tip>
  );
}
