"use client";
import { Switch } from "./ui/switch";
import { common } from "@/lib/i18n/common";
import { useT } from "@/lib/i18n/react";

export function SoundToggle({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const t = useT(common);
  return (
    <label
      className="sound-setting"
      data-enabled={enabled}
      title={enabled ? t("sound.on") : t("sound.off")}
    >
      <svg
        className="sound-speaker"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M11 5 6 9H3v6h3l5 4l0-14Z" />
        <path className="sound-wave sound-wave-near" d="M15 8a6 6 0 0 1 0 8" />
        <path className="sound-wave sound-wave-far" d="M18 5a10 10 0 0 1 0 14" />
        <path className="sound-muted-mark" d="m16 9 5 6m0-6-5 6" />
      </svg>
      <Switch aria-label={t("sound.label")} checked={enabled} onCheckedChange={onChange} />
    </label>
  );
}
