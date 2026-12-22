"use client";
// The bench's own toggles in the playback bar, the same in every experiment.
import { t } from "@pa/i18n";
import { Button } from "@pa/ui/components/button";
import { Tip } from "@pa/ui/components/tip";
import { LayersIcon, SearchIcon } from "@pa/ui/icons";

/** Shows or hides the names of the parts on the bench. */
export function LabelsButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <Tip name={t("lab.playback.labels")} does={t("lab.tip.labels")}>
      <Button
        variant="ghost"
        size="icon"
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
    <Tip name={t("lab.magnifier.label")} does={t("lab.tip.magnifier")} keys="M">
      <Button
        variant="ghost"
        size="icon"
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
