"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GameView } from "@/lib/isle/game";
import { tableAudioCue, turnCueKey, type TableCue } from "@/lib/isle/audio-cues";
import { playTableCue } from "@/lib/audio-tones";

export function useTableAudio(enabled: boolean) {
  const ctx = useRef<AudioContext | null>(null),
    enabledRef = useRef(enabled);
  const current = useRef<ReturnType<typeof tableAudioCue>>(null),
    seen = useRef(new Set<string>());
  const stops = useRef<(() => void)[]>([]),
    repeat = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [ready, setReady] = useState(false);
  enabledRef.current = enabled;
  const silence = useCallback(() => {
    if (repeat.current) {
      clearTimeout(repeat.current);
      repeat.current = null;
    }
    stops.current.forEach((stop) => stop());
    stops.current = [];
  }, []);
  const play = useCallback((cue: TableCue) => {
    if (!enabledRef.current || ctx.current?.state !== "running") return;
    if (cue !== "action") {
      stops.current.forEach((stop) => stop());
      stops.current = [];
    }
    if (stops.current.length > 12) {
      stops.current.forEach((stop) => stop());
      stops.current = [];
    }
    stops.current.push(playTableCue(ctx.current, cue));
  }, []);
  const announce = useCallback(() => {
    const target = current.current;
    if (
      !target ||
      !enabledRef.current ||
      ctx.current?.state !== "running" ||
      seen.current.has(target.key)
    )
      return;
    seen.current.add(target.key);
    if (seen.current.size > 100) seen.current = new Set([target.key]);
    play(target.cue);
    if (target.cue === "attention")
      repeat.current = setTimeout(() => {
        repeat.current = null;
        if (current.current?.key === target.key) play("attention");
      }, 12000);
  }, [play]);
  const observe = useCallback(
    (g: GameView | null, blocked = false) => {
      const next = tableAudioCue(g, blocked);
      if (next?.key !== current.current?.key) {
        silence();
        current.current = next;
      }
      // A mandatory step takes priority over a simultaneous turn notification.
      if (g && next?.cue === "attention") seen.current.add(turnCueKey(g));
      announce();
    },
    [announce, silence],
  );
  const activate = useCallback(
    (force = false) => {
      if (force) enabledRef.current = true;
      if (!enabledRef.current) return;
      try {
        if (!ctx.current || ctx.current.state === "closed") ctx.current = new AudioContext();
        const audio = ctx.current;
        const previewKey = current.current?.key,
          awaiting = current.current && !seen.current.has(current.current.key);
        void audio
          .resume()
          .then(() => {
            if (ctx.current !== audio) return;
            setReady(audio.state === "running");
            if (!enabledRef.current) return;
            announce();
            if (force && !awaiting && current.current?.key === previewKey)
              play(current.current?.cue === "attention" ? "attention" : "own");
          })
          .catch(() => setReady(false));
      } catch {
        setReady(false);
      }
    },
    [announce, play],
  );
  useEffect(() => {
    const unlock = () => activate();
    document.addEventListener("pointerdown", unlock, { capture: true });
    document.addEventListener("keydown", unlock, { capture: true });
    return () => {
      document.removeEventListener("pointerdown", unlock, true);
      document.removeEventListener("keydown", unlock, true);
    };
  }, [activate]);
  useEffect(() => {
    if (!enabled) silence();
    else announce();
  }, [enabled, announce, silence]);
  useEffect(
    () => () => {
      silence();
      const audio = ctx.current;
      ctx.current = null;
      if (audio) void audio.close().catch(() => {});
    },
    [silence],
  );
  return {
    ready,
    activate,
    observe,
    chime: () => {
      if (current.current?.cue !== "attention") play("action");
    },
  };
}
