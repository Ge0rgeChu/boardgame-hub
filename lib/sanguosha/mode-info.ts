import type { GameMode, Team } from "./modes";

export const MODE_INFO: Record<
  GameMode,
  { name: string; players: number[]; edition: string; summary: string }
> = {
  identity: {
    name: "经典身份局",
    players: [4, 5, 6, 7, 8, 9, 10],
    edition: "经典标准版",
    summary:
      "主公先五选一，其余三选一（十人两选一）；四人主公不加体力。六、八人可选双内奸，十人固定双内奸。",
  },
  duel: {
    name: "1v1 三将对决",
    players: [2],
    edition: "2011 经典规则",
    summary:
      "十将明暗轮选，各取五将，秘密安排三将顺序。先选方后行动；先行动者首摸少一张，三将全败才落败。",
  },
  landlord: {
    name: "三人斗地主",
    players: [3],
    edition: "2024 面杀规则 · 经典将池",
    summary: "三张候选先叫分，地主追加两张候选及一点体力；地主飞扬、跋扈，农民队友阵亡可发动共苦。",
  },
  "two-v-two": {
    name: "2v2 同袍",
    players: [4],
    edition: "经典2v2 · 2024面杀选将",
    summary:
      "先选队，每队共享十将；1、4号对2、3号，依座次行动。1号首摸少一张，4号起手多一张；可查看队友手牌，队友阵亡摸一张。",
  },
  "three-v-three": {
    name: "3v3 统帅",
    players: [6],
    edition: "2011 经典规则",
    summary: "每方主帅从八将中部署三将；双方交替选择主帅或前锋行动，击败对方主帅获胜，不加入闪电。",
  },
};
export const GAME_MODES = Object.keys(MODE_INFO) as GameMode[];
export function modeLabel(mode: GameMode, count: number) {
  return `${MODE_INFO[mode].name} · ${count}人`;
}
export function teamLabel(mode: GameMode, team: Team | null, leader = false) {
  if (!team) return "阵营待定";
  if (mode === "landlord") return team === "warm" ? "地主" : "农民";
  if (mode === "duel") return team === "warm" ? "先选方" : "后选方";
  return `${team === "warm" ? "暖色方" : "冷色方"}${mode === "three-v-three" ? (leader ? "主帅" : "前锋") : ""}`;
}
