"use client";

import { RATES, VERBOSITY } from "@pa/audio";
import { t, type MessageKey } from "@pa/i18n";

import type { useAudio } from "./use-audio";
import { ValueSlider } from "@pa/ui/components/value-slider";

type Audio = ReturnType<typeof useAudio>;

/** Sound, once it is on: how much the spoken coach says, its speed and voice, and a volume per layer. */
export function SoundSettings({
  audio,
  countAlong = false,
}: {
  audio: Pick<Audio, "settings" | "update" | "canSpeak" | "voices">;
  /** Whether this experiment counts aloud (the pendulum's swings). */
  countAlong?: boolean;
}) {
  const { settings, update, canSpeak, voices } = audio;
  const volumes = [
    ["voiceVolume", "lab.audio.voiceVolume"],
    ...(countAlong ? ([["countVolume", "lab.audio.countVolume"]] as const) : []),
    ["soundsVolume", "lab.audio.soundsVolume"],
  ] as const;
  return (
    <div className="flex flex-col gap-3 text-sm">
      {!canSpeak && <p className="text-warn">{t("lab.audio.noSpeech")}</p>}
      <label className="flex items-center justify-between gap-3">
        {t("lab.audio.verbosity")}
        <select
          className="h-9 border border-input bg-background px-2 text-sm text-foreground"
          value={settings.verbosity}
          onChange={(e) => update({ verbosity: e.target.value as (typeof VERBOSITY)[number] })}
        >
          {VERBOSITY.map((v) => (
            <option key={v} value={v}>
              {t(`lab.audio.verbosity.${v}` as MessageKey)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center justify-between gap-3">
        {t("lab.audio.rate")}
        <select
          className="h-9 border border-input bg-background px-2 font-mono text-sm text-foreground"
          value={settings.rate}
          onChange={(e) => update({ rate: Number(e.target.value) as (typeof RATES)[number] })}
        >
          {RATES.map((r) => (
            <option key={r} value={r}>
              {r}×
            </option>
          ))}
        </select>
      </label>
      {voices.length > 0 && (
        <label className="flex items-center justify-between gap-3">
          {t("lab.audio.voice")}
          <select
            className="h-9 max-w-40 border border-input bg-background px-2 text-sm text-foreground"
            value={settings.voice ?? ""}
            onChange={(e) => update({ voice: e.target.value || undefined })}
          >
            <option value="">{t("lab.audio.voiceAuto")}</option>
            {voices.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {volumes.map(([key, label]) => (
        <ValueSlider
          key={key}
          label={t(label)}
          min={0}
          max={1}
          step={0.1}
          value={settings[key]}
          format={(v) => `${Math.round(v * 100)}%`}
          widest="100%"
          onChange={(v) => update({ [key]: v })}
        />
      ))}
      {countAlong && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={settings.countAlong}
            onChange={(e) => update({ countAlong: e.target.checked })}
          />
          {t("lab.audio.countAlong")}
        </label>
      )}
    </div>
  );
}
