import type { Action, Phase } from "./classic";
import type { Ref } from "../i18n/core";

export type Prison = {
  kind: "normal" | "super";
  sender: number | null;
  stays: number;
  collected: string[];
  broken?: boolean;
  collectedCount?: number;
};
export type Task =
  | {
      kind: "rent";
      player: number;
      owner: number;
      tile: number;
      amount: number;
      boosted: boolean;
      reversed?: boolean;
      cancelled?: boolean;
      relieved?: boolean;
    }
  | {
      kind: "jail";
      player: number;
      prison: "normal" | "super";
      sender: number | null;
      chain: number[];
    }
  | { kind: "purchase"; player: number; tile: number; stolen?: boolean }
  | { kind: "release"; player: number; loaned?: number[] }
  | { kind: "caper"; player: number; sender: number }
  | { kind: "mortgage"; player: number; tile: number }
  | { kind: "exit"; player: number }
  | { kind: "land"; player: number; train?: boolean; special?: "rail" | "utility" }
  | { kind: "move"; player: number; steps: number }
  | { kind: "itinerary"; player: number }
  | {
      kind: "debt";
      player: number;
      to: number | null;
      amount: number;
      reason: string;
      reasonRef?: Ref;
    };
export type Frame = { actor: number; card: string; action: Action; cancelled?: boolean };
export type JailState = {
  version: 1 | 2;
  activeUsed?: boolean;
  normal: string[];
  super: string[];
  counts: { normal: number; super: number };
  notes: Record<number, number[]>;
  readyAt: Record<string, number>;
  ownTurns: number[];
  prison: Record<number, Prison>;
  handCounts: number[];
  build: { player: number; tile: number } | null;
  initialRoll: boolean;
  resume: Phase;
  queue: Task[];
  prompt: Task | null;
  stack: Frame[];
  passed: number[];
  deadline: number;
  round: number;
  starter: number;
  turnsInRound: number;
  finalRound: number | null;
  winners: number[];
  finishReason: string | null;
  /** The key `finishReason` was made from. */
  finishRef?: Ref;
  eventDie: { kind: "escape" | "heist"; face: number; label: string } | null;
};
