import { bundle } from "../i18n/core";

/**
 * Sanguosha table text in both languages: mode and team labels, prompts,
 * buttons, hints, card and target reasons. Chinese strings are the original
 * copy. Card and ability names come in as params from sgsNames (names.ts).
 * English follows docs/i18n-glossary.md.
 */
export const sgsPrompts = bundle(
  {
    // Modes and teams
    "sgs.mode.identity.name": "经典身份局",
    "sgs.mode.identity.edition": "经典标准版",
    "sgs.mode.identity.summary":
      "主公先五选一，其余三选一（十人两选一）；四人主公不加体力。六、八人可选双内奸，十人固定双内奸。",
    "sgs.mode.duel.name": "1v1 三将对决",
    "sgs.mode.duel.edition": "2011 经典规则",
    "sgs.mode.duel.summary":
      "十将明暗轮选，各取五将，秘密安排三将顺序。先选方后行动；先行动者首摸少一张，三将全败才落败。",
    "sgs.mode.landlord.name": "三人斗地主",
    "sgs.mode.landlord.edition": "2024 面杀规则 · 经典将池",
    "sgs.mode.landlord.summary":
      "三张候选先叫分，地主追加两张候选及一点体力；地主飞扬、跋扈，农民队友阵亡可发动共苦。",
    "sgs.mode.two-v-two.name": "2v2 同袍",
    "sgs.mode.two-v-two.edition": "经典2v2 · 2024面杀选将",
    "sgs.mode.two-v-two.summary":
      "先选队，每队共享十将；1、4号对2、3号，依座次行动。1号首摸少一张，4号起手多一张；可查看队友手牌，队友阵亡摸一张。",
    "sgs.mode.three-v-three.name": "3v3 统帅",
    "sgs.mode.three-v-three.edition": "2011 经典规则",
    "sgs.mode.three-v-three.summary":
      "每方主帅从八将中部署三将；双方交替选择主帅或前锋行动，击败对方主帅获胜，不加入闪电。",
    "sgs.mode.label": "{name} · {count}人",
    "sgs.mode.team.unset": "阵营待定",
    "sgs.mode.team.landlord": "地主",
    "sgs.mode.team.farmers": "农民",
    "sgs.mode.team.firstPicker": "先选方",
    "sgs.mode.team.secondPicker": "后选方",
    "sgs.mode.team.warm": "暖色方",
    "sgs.mode.team.cool": "冷色方",
    "sgs.mode.team.warmLeader": "暖色方主帅",
    "sgs.mode.team.coolLeader": "冷色方主帅",
    "sgs.mode.team.warmVanguard": "暖色方前锋",
    "sgs.mode.team.coolVanguard": "冷色方前锋",
    // Landlord mode abilities, which names.ts doesn't list
    "sgs.mode.skill.feiyang": "飞扬",
    "sgs.mode.skill.gongku": "共苦",
  },
  {
    // Modes and teams
    "sgs.mode.identity.name": "Identity mode",
    "sgs.mode.identity.edition": "Classic standard edition",
    "sgs.mode.identity.summary":
      "The Lord picks one of five generals, everyone else one of three (one of two with ten players); with four players the Lord gets no extra life. Six or eight players can have two Spies; ten players always do.",
    "sgs.mode.duel.name": "One vs One: Three Generals",
    "sgs.mode.duel.edition": "2011 classic rules",
    "sgs.mode.duel.summary":
      "Take turns drafting from ten generals, some face up and some face down, five each, then secretly set the order of three. The first picker acts second; whoever acts first draws one fewer card on the first draw. You lose only when all three generals are defeated.",
    "sgs.mode.landlord.name": "Landlord (Dou Dizhu)",
    "sgs.mode.landlord.edition": "2024 tabletop rules · classic generals",
    "sgs.mode.landlord.summary":
      "Bid after seeing three candidate generals; the Landlord gets two more candidates and 1 extra life. The Landlord has Soar and Overbearing; a Farmer whose teammate dies can use Shared Hardship.",
    "sgs.mode.two-v-two.name": "Two vs Two: Comrades",
    "sgs.mode.two-v-two.edition": "Classic 2v2 · 2024 tabletop draft",
    "sgs.mode.two-v-two.summary":
      "Pick teams first; each team shares ten generals. Seats 1 and 4 play seats 2 and 3, in seat order. Seat 1 draws one fewer card on the first draw and seat 4 starts with one extra card. You can see your teammate's hand, and you draw a card when your teammate dies.",
    "sgs.mode.three-v-three.name": "Three vs Three: Commanders",
    "sgs.mode.three-v-three.edition": "2011 classic rules",
    "sgs.mode.three-v-three.summary":
      "Each Commander deploys three of eight generals. The teams take turns acting with their Commander or their Vanguards. Defeat the enemy Commander to win. Lightning is not used.",
    "sgs.mode.label": "{name} · {count} players",
    "sgs.mode.team.unset": "Team not set",
    "sgs.mode.team.landlord": "Landlord",
    "sgs.mode.team.farmers": "Farmers",
    "sgs.mode.team.firstPicker": "First picker",
    "sgs.mode.team.secondPicker": "Second picker",
    "sgs.mode.team.warm": "Warm team",
    "sgs.mode.team.cool": "Cool team",
    "sgs.mode.team.warmLeader": "Warm Commander",
    "sgs.mode.team.coolLeader": "Cool Commander",
    "sgs.mode.team.warmVanguard": "Warm Vanguard",
    "sgs.mode.team.coolVanguard": "Cool Vanguard",
    "sgs.mode.skill.feiyang": "Soar",
    "sgs.mode.skill.gongku": "Shared Hardship",
  },
);
export type SgsPromptKey = keyof typeof sgsPrompts.zh;
