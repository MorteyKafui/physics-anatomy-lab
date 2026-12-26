"use client";
// Lab settings (LabRoom board): everything about how the student works, in one window that the
// cog in the rail opens. It loads the first time it is opened.
import { coachIsOn, HELP_LEVELS, setSkillLevel, type HelpLevel } from "@pa/engine";
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/lab-room";
import { cn } from "@pa/ui";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@pa/ui/components/dialog";
import { XIcon } from "@pa/ui/icons";
import type { ReactNode } from "react";

import { chooseLite } from "../lite";
import { useLite } from "../lite-mode";
import { SoundSettings } from "./lab-controls";
import { ShareLink } from "./lab-switch";
import type { AttemptHandle } from "./use-attempt";
import type { useAudio } from "./use-audio";

const SKILLS = ["apparatus", "measurement", "tabulation", "graph", "analysis"] as const;

export interface LabSettingsProps {
  experimentId: string;
  handle: AttemptHandle;
  audio: Pick<ReturnType<typeof useAudio>, "settings" | "update" | "canSpeak" | "voices">;
  /** Whether the experiment counts the swings aloud. */
  countAlong: boolean;
  uncertain: boolean;
  setUncertain: (on: boolean) => void;
  labels: boolean;
  setLabels: (on: boolean) => void;
}

export function LabSettings({
  open,
  onOpenChange,
  ...p
}: LabSettingsProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { handle, audio } = p;
  const state = handle.state;
  const lite = useLite();
  // In an exam the coach is off: there is no help to choose.
  const help = coachIsOn(state);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        data-lab-settings
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 text-sm duration-200 sm:max-w-[560px] data-open:slide-in-from-bottom-4 motion-reduce:animate-none"
      >
        <header className="flex items-center gap-4 border-b border-border px-6 py-4">
          <DialogTitle className="flex-1 font-display text-2xl font-bold">
            {t("lab.settings.title")}
          </DialogTitle>
          <DialogClose
            aria-label={t("lab.settings.close")}
            className="flex size-11 items-center justify-center text-soft hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <XIcon className="size-5" aria-hidden />
          </DialogClose>
        </header>
        <DialogDescription className="sr-only">{t("lab.settings.about")}</DialogDescription>
        <div className="flex flex-col overflow-y-auto">
          {help && (
            <section className="flex flex-col gap-3 border-b border-border px-6 py-5">
              <h3 id="help-level" className="text-base font-semibold">
                {t("lab.settings.help")}
              </h3>
              <div
                role="radiogroup"
                aria-labelledby="help-level"
                className="grid gap-2 sm:grid-cols-3"
              >
                {HELP_LEVELS.map((level) => (
                  <HelpCard
                    key={level}
                    level={level}
                    on={state.helpLevel === level}
                    onPick={() => void handle.dispatch({ type: "set-help-level", level })}
                  />
                ))}
              </div>
              <details className="group">
                <summary className="cursor-pointer py-1.5 text-soft hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                  {t("lab.settings.perSkill")}
                </summary>
                <div className="mt-2 flex flex-col gap-2">
                  <p className="text-muted-foreground">{t("lab.assist.hint")}</p>
                  {SKILLS.map((skill) => (
                    <label key={skill} className="flex items-center justify-between gap-3">
                      {t(`lab.assist.skill.${skill}` as MessageKey)}
                      <select
                        className="h-10 border border-input bg-background px-2 text-foreground"
                        value={state.skillLevels[skill] ?? ""}
                        onChange={(e) => {
                          const level = (e.target.value || undefined) as HelpLevel | undefined;
                          const ev = setSkillLevel(handle.state, skill, level);
                          if (ev) void handle.record([ev]);
                        }}
                      >
                        <option value="">
                          {t("lab.assist.same", {
                            level: t(`lab.helpLevel.${state.helpLevel}` as MessageKey),
                          })}
                        </option>
                        {HELP_LEVELS.map((level) => (
                          <option key={level} value={level}>
                            {t(`lab.helpLevel.${level}` as MessageKey)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </details>
            </section>
          )}
          <Toggle
            name={t("lab.settings.sound")}
            does={t(p.countAlong ? "lab.settings.soundCount" : "lab.settings.soundDoes")}
            on={audio.settings.on}
            onChange={(on) => audio.update({ on })}
          >
            {audio.settings.on && (
              <div className="px-6 pb-5">
                <SoundSettings audio={audio} countAlong={p.countAlong} />
              </div>
            )}
          </Toggle>
          {help && (
            <Toggle
              name={t("lab.uncertainties")}
              does={t("lab.settings.uncertaintiesDoes")}
              on={p.uncertain}
              onChange={p.setUncertain}
            />
          )}
          <Toggle
            name={t("lab.playback.labels")}
            does={t("lab.settings.labelsDoes")}
            on={p.labels}
            onChange={p.setLabels}
          />
          <Toggle
            name={t("lab.settings.lite")}
            does={t("lab.settings.liteDoes")}
            on={lite}
            onChange={chooseLite}
          />
          <div className="flex items-center justify-between gap-4 px-6 py-4">
            <span className="flex flex-col">
              <span className="font-semibold">{t("lab.settings.share")}</span>
              <span className="text-muted-foreground">{t("lab.settings.shareDoes")}</span>
            </span>
            <ShareLink experimentId={p.experimentId} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function HelpCard({ level, on, onPick }: { level: HelpLevel; on: boolean; onPick: () => void }) {
  return (
    <label
      className={cn(
        "flex cursor-pointer flex-col gap-1 border p-3.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
        on
          ? "border-foreground bg-foreground text-background"
          : "border-input text-soft hover:bg-raised",
      )}
    >
      <input type="radio" name="help-level" className="sr-only" checked={on} onChange={onPick} />
      <span className={cn("text-base font-semibold", !on && "text-foreground")}>
        {t(`lab.helpLevel.${level}` as MessageKey)}
      </span>
      <span>{t(`lab.settings.help.${level}` as MessageKey)}</span>
    </label>
  );
}

function Toggle({
  name,
  does,
  on,
  onChange,
  children,
}: {
  name: string;
  does: string;
  on: boolean;
  onChange: (on: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <div className="border-b border-border">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={name}
        onClick={() => onChange(!on)}
        className="flex w-full items-center gap-4 px-6 py-4 text-left hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="flex flex-1 flex-col">
          <span className="font-semibold">{name}</span>
          <span className="text-muted-foreground">{does}</span>
        </span>
        <span
          aria-hidden
          className={cn(
            "relative h-6 w-11 shrink-0 border-[1.5px] transition-colors",
            on ? "border-accent-fill bg-accent-wash" : "border-input",
          )}
        >
          <span
            className={cn(
              "absolute inset-y-0.5 left-0.5 w-[18px] transition-transform duration-200 motion-reduce:transition-none",
              on ? "translate-x-[18px] bg-accent-fill" : "bg-muted-foreground",
            )}
          />
        </span>
      </button>
      {children}
    </div>
  );
}
