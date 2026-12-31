import type { TableCue } from "./isle/audio-cues";

// Original synthesized cues: no network fetch or decoded audio is needed.
export const CUE_NOTES: Record<
  TableCue,
  { at: number; hz: number; length: number; gain: number }[]
> = {
  turn: [
    { at: 0, hz: 392, length: 0.18, gain: 0.065 },
    { at: 0.13, hz: 294, length: 0.24, gain: 0.045 },
  ],
  own: [
    { at: 0, hz: 659.25, length: 0.32, gain: 0.18 },
    { at: 0.18, hz: 830.61, length: 0.32, gain: 0.18 },
    { at: 0.36, hz: 987.77, length: 0.56, gain: 0.2 },
    { at: 0.74, hz: 1318.51, length: 0.62, gain: 0.14 },
  ],
  attention: [
    { at: 0, hz: 880, length: 0.2, gain: 0.2 },
    { at: 0.22, hz: 1174.66, length: 0.32, gain: 0.2 },
    { at: 0.67, hz: 880, length: 0.2, gain: 0.2 },
    { at: 0.89, hz: 1174.66, length: 0.5, gain: 0.2 },
  ],
  action: [{ at: 0, hz: 523.25, length: 0.12, gain: 0.035 }],
};

export function playTableCue(context: BaseAudioContext, cue: TableCue) {
  const start = context.currentTime + 0.012,
    voices: OscillatorNode[] = [],
    gains: GainNode[] = [];
  const bright = cue === "own" || cue === "attention";
  for (const note of CUE_NOTES[cue]) {
    // A quiet second partial gives the alerts presence on small speakers.
    for (const partial of bright ? [1, 2] : [1]) {
      const oscillator = context.createOscillator(),
        gain = context.createGain(),
        at = start + note.at;
      oscillator.type = "sine";
      oscillator.frequency.value = note.hz * partial;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(note.gain * (partial === 1 ? 1 : 0.22), at + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + note.length);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + note.length + 0.02);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      voices.push(oscillator);
      gains.push(gain);
    }
  }
  return () => {
    for (const gain of gains) {
      gain.gain.cancelScheduledValues(context.currentTime);
      gain.gain.setValueAtTime(0, context.currentTime);
    }
    for (const voice of voices)
      try {
        voice.stop();
      } catch {
        /* Already stopped. */
      }
  };
}
