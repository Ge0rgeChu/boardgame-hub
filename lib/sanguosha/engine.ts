import { uniformIndex } from "../random";
import { coreGeneral, GENERAL_SEX, hasSkill, type GeneralId } from "./skills";
import { projectPresentation, recordPublicCard, type PresentationState } from "./presentation";
import {
  identityRoles,
  MODE_RULESET,
  type EffectDirection,
  type EngineSetup,
  type GameMode,
  type ModeState,
  type Team,
} from "./modes";
export type { EngineSetup, GameMode, Team } from "./modes";
export { MODE_RULESET } from "./modes";
import {
  createDeck,
  isRed,
  isBlack,
  RULESET,
  shuffled,
  type PlayingCard,
  type RandomIndex,
  type Role,
} from "./deck";

export type Slot = "weapon" | "armor" | "offensive" | "defensive";
export interface Player {
  id: string;
  name: string;
  role: Role;
  general: GeneralId | null;
  sex: "male" | "female" | "none";
  hp: number;
  maxHp: number;
  alive: boolean;
  hand: string[];
  equipment: Partial<Record<Slot, string>>;
  judging: string[];
}
interface Effect {
  kind: "effect";
  source: string | null;
  target: string;
  card: string;
  mode: "normal" | "judgment";
  secondary?: string;
  doubleSwordDone?: boolean;
  tiejiDone?: boolean;
  cannotJink?: boolean;
  liuliDone?: boolean;
  uncounterable?: boolean;
}
interface VirtualCard {
  id: string;
  name: "slash" | "jink" | "peach" | "dismantlement" | "indulgence" | "duel";
  suit: PlayingCard["suit"] | "none";
  rank: number;
  ex: false;
  color: "red" | "black" | "none";
  subcards: string[];
  fromHand: boolean;
  originSkill?: "lijian";
}
type Weapon = "double_sword" | "blade" | "axe" | "kylin_bow" | "ice_sword";
type JudgmentContinuation =
  | { kind: "aidArmor"; aid: Extract<Pending, { kind: "lordAid" }> }
  | { kind: "delayed"; effect: Effect }
  | { kind: "armor"; response: Extract<Pending, { kind: "respond" }> }
  | { kind: "tieji"; effect: Effect }
  | { kind: "ganglie"; actor: string; source: string | null }
  | { kind: "luoshen"; actor: string };
interface Judgment {
  who: string;
  card: string;
  reason: "lightning" | "indulgence" | "armor" | "tieji" | "ganglie" | "luoshen";
  retrials: string[];
  index: number;
  continuation: JudgmentContinuation;
}
type Task =
  | { kind: "endTurn"; player: string }
  | { kind: "nextTurn"; player: string }
  | { kind: "equip"; player: string; card: string; slot: Slot }
  | {
      kind: "damage";
      target: string;
      source: string | null;
      amount: number;
      cardName?: string;
      cause?: string;
    }
  | { kind: "jianxiong"; player: string; card: string }
  | { kind: "fankui"; player: string; source: string | null }
  | { kind: "yiji"; player: string; remaining: number }
  | { kind: "turnPhases"; player: string }
  | { kind: "judgePhase"; player: string }
  | { kind: "ganglie"; player: string; source: string | null }
  | Effect
  | { kind: "finish"; card: string }
  | { kind: "begin"; player: string }
  | { kind: "draw"; player: string }
  | { kind: "play"; player: string }
  | { kind: "kurouDraw"; player: string }
  | { kind: "fanjianGive"; player: string; card: string }
  | { kind: "graceStart"; count: number }
  | { kind: "graceEnd" };
export type Pending =
  | { kind: "teamTurn"; actor: string; choices: string[] }
  | { kind: "feiyang" | "gongku"; actor: string }
  | {
      kind: "lordAid";
      actor: string;
      lord: string;
      need: "slash" | "jink";
      use: "play" | "response" | "forced";
      targets: string[];
      order: string[];
      index: number;
      armorAttempted: boolean;
      resume: Pending | null;
    }
  | { kind: "jianxiong"; actor: string; damageCard: string }
  | { kind: "liuli"; actor: string; effect: Effect }
  | { kind: "guanxing" | "biyue"; actor: string }
  | { kind: "guanxingArrange"; actor: string; cards: string[] }
  | {
      kind: "lossSkill";
      actor: string;
      skill: "lianying" | "xiaoji";
      remaining: number;
      resume: Pending | null;
      finishCard?: string;
    }
  | { kind: "guicai" | "tiandu"; actor: string; judgment: Judgment }
  | { kind: "fankui"; actor: string; source: string }
  | { kind: "yiji"; actor: string; remaining: number }
  | { kind: "yijiGive"; actor: string; cards: string[]; remaining: number }
  | { kind: "luoshen"; actor: string }
  | {
      kind: "jizhi";
      actor: string;
      resume: Pending | null;
      finishCard?: string;
    }
  | { kind: "fanjian"; actor: string; source: string }
  | { kind: "ganglie"; actor: string; source: string | null }
  | { kind: "ganglieCost"; actor: string; source: string }
  | { kind: "tieji"; actor: string; effect: Effect }
  | { kind: "drawSkill"; actor: string; skill: "tuxi" | "luoyi" | "yingzi"; drawCount?: number }
  | { kind: "keji"; actor: string }
  | {
      kind: "weapon";
      weapon: Weapon;
      actor: string;
      target: string;
      card: string;
      effect?: Effect;
      aidTried?: boolean;
    }
  | { kind: "doubleSword"; actor: string; source: string; effect: Effect }
  | { kind: "iceDiscard"; actor: string; target: string; remaining: number }
  | {
      kind: "nullify";
      actor: string;
      order: string[];
      index: number;
      canceled: boolean;
      effect: Effect;
    }
  | {
      kind: "respond";
      actor: string;
      source: string;
      card: string;
      need: "slash" | "jink";
      duel: boolean;
      ignoreArmor: boolean;
      armorAttempted: boolean;
      remaining: number;
      aidTried?: boolean;
    }
  | {
      kind: "rescue";
      actor: string;
      source: string | null;
      victim: string;
      order: string[];
      index: number;
    }
  | {
      kind: "choose";
      actor: string;
      target: string;
      mode: "snatch" | "dismantlement" | "fankui";
    }
  | { kind: "grace"; actor: string }
  | {
      kind: "collateral";
      actor: string;
      source: string;
      target: string;
      card: string;
      aidTried?: boolean;
    };
export interface Game {
  kind: "sanguosha";
  ruleset: typeof RULESET | typeof MODE_RULESET;
  includeEx: boolean;
  mode?: GameMode;
  modeState?: ModeState;
  revision: number;
  status: "active" | "finished";
  players: Player[];
  cards: Record<string, PlayingCard>;
  virtual: Record<string, VirtualCard>;
  convertedJudgments?: Record<string, "indulgence">;
  deck: string[];
  discard: string[];
  processing: string[];
  market: string[];
  turn: string;
  phase: "resolving" | "play" | "discard";
  slashUsed: number;
  slashPlayed: boolean;
  luoyi: boolean;
  rendeGiven?: number;
  skillUses: ("zhiheng" | "qingnang" | "fanjian" | "jieyin" | "lijian")[];
  skipPlay: boolean;
  tasks: Task[];
  pending: Pending | null;
  winner: "lord" | "rebel" | "renegade" | "warm" | "cool" | "landlord" | "farmers" | null;
  events: string[];
  /** Bounded public presentation history; missing in older compatible v5 saves. */
  presentation?: PresentationState;
  receipts: { actor: string; id: string }[];
}
export type Action =
  | { type: "play"; card: string; targets?: string[]; direction?: EffectDirection }
  | { type: "respond"; card: string; targets?: string[] }
  | { type: "spear"; cards: string[]; targets?: string[]; direction?: EffectDirection }
  | {
      type: "convert";
      skill: "wusheng" | "longdan" | "qixi" | "jijiu" | "qingguo" | "guose";
      card: string;
      targets?: string[];
      direction?: EffectDirection;
    }
  | { type: "skill"; skill: "zhiheng"; cards: string[] }
  | { type: "skill"; skill: "qingnang"; cards: string[]; target: string }
  | { type: "skill"; skill: "kurou" }
  | { type: "skill"; skill: "tuxi"; targets: string[] }
  | { type: "skill"; skill: "fanjian"; target: string }
  | { type: "skill"; skill: "jieyin"; cards: string[]; target: string }
  | { type: "skill"; skill: "liuli"; cards: string[]; target: string }
  | { type: "skill"; skill: "lijian"; cards: string[]; targets: string[] }
  | { type: "skill"; skill: "rende"; cards: string[]; target: string }
  | { type: "lord-aid"; targets?: string[] }
  | { type: "suit"; suit: PlayingCard["suit"] }
  | { type: "invoke" }
  | { type: "pass" }
  | { type: "end" }
  | { type: "armor" }
  | { type: "discard"; cards: string[] }
  | { type: "choose"; zone: "hand" | "equipment" | "judging"; card?: string }
  | { type: "take"; card: string }
  | { type: "give"; card: string; target: string }
  | { type: "arrange"; top: string[]; bottom: string[] }
  | { type: "team-turn"; player: string }
  | { type: "feiyang"; cards: string[]; card: string }
  | { type: "mode-choice"; choice: "heal" | "draw" };
export interface Envelope {
  revision: number;
  requestId: string;
}
const weaponRange: Record<string, number> = {
  crossbow: 1,
  double_sword: 2,
  qinggang_sword: 2,
  blade: 3,
  spear: 3,
  axe: 3,
  halberd: 4,
  kylin_bow: 5,
  ice_sword: 2,
};
export function equipmentSlot(name: string): Slot | null {
  if (name in weaponRange) return "weapon";
  if (["eight_diagram", "renwang_shield"].includes(name)) return "armor";
  if (["chitu", "dayuan", "zixing"].includes(name)) return "offensive";
  if (["dilu", "jueying", "zhuahuangfeidian"].includes(name)) return "defensive";
  return null;
}
const player = (g: Game, id: string) => {
  const p = g.players.find((p) => p.id === id);
  if (!p) throw new Error("座位不存在");
  return p;
};
const modeOf = (g: Game): GameMode => g.mode ?? "identity";
const lordSkills = (g: Game) => modeOf(g) === "identity";
const otherTeam = (team: Team): Team => (team === "warm" ? "cool" : "warm");
const card = (g: Game, id: string): PlayingCard | VirtualCard => {
  const c = g.cards[id] ?? g.virtual[id];
  if (!c) throw new Error("牌不存在");
  if (g.convertedJudgments?.[id]) return { ...c, name: g.convertedJudgments[id] };
  return c;
};
const requireRule = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};
const equipped = (g: Game, p: Player, slot: Slot) =>
  p.equipment[slot] ? card(g, p.equipment[slot]!).name : null;
function note(g: Game, text: string) {
  g.events.push(text);
  if (g.events.length > 80) g.events.shift();
}
function offerJizhi(g: Game, p: Player, name: string) {
  if (
    hasSkill(p, "jizhi") &&
    [
      "snatch",
      "dismantlement",
      "ex_nihilo",
      "duel",
      "savage_assault",
      "archery_attack",
      "god_salvation",
      "amazing_grace",
      "collateral",
      "nullification",
    ].includes(name)
  )
    g.pending = { kind: "jizhi", actor: p.id, resume: g.pending };
}
function offerLossSkills(
  g: Game,
  before: Player[],
  responseCleanup?: { actor: string; card: string },
  beforeIncarnations?: Record<string, number>,
) {
  if (g.status !== "active") return;
  const windows: Omit<Extract<Pending, { kind: "lossSkill" }>, "resume">[] = [];
  for (const old of before) {
    const current = player(g, old.id);
    if ((g.modeState?.incarnations?.[old.id] ?? 0) !== (beforeIncarnations?.[old.id] ?? 0))
      continue;
    if (!current.alive) continue;
    if (hasSkill(current, "lianying") && old.hand.length > 0 && current.hand.length === 0)
      windows.push({
        kind: "lossSkill",
        actor: current.id,
        skill: "lianying",
        remaining: 1,
        ...(responseCleanup?.actor === current.id ? { finishCard: responseCleanup.card } : {}),
      });
    if (hasSkill(current, "xiaoji")) {
      const remaining = Object.values(old.equipment).filter(
        (id) => !Object.values(current.equipment).includes(id),
      ).length;
      if (remaining)
        windows.push({
          kind: "lossSkill",
          actor: current.id,
          skill: "xiaoji",
          remaining,
        });
    }
  }
  for (const window of windows.reverse()) g.pending = { ...window, resume: g.pending };
}
function finishLossChoice(g: Game, pending: Extract<Pending, { kind: "lossSkill" }>) {
  if (pending.remaining > 1) pending.remaining--;
  else {
    if (pending.finishCard) finishCard(g, pending.finishCard);
    g.pending = pending.resume;
  }
}
function canJijiang(g: Game, p: Player) {
  return lordSkills(g) && p.alive && p.role === "lord" && hasSkill(p, "jijiang");
}
function beginLordAid(g: Game, p: Player, targets: string[] = []) {
  let need: "slash" | "jink", use: "play" | "response" | "forced";
  const resume = g.pending;
  requireRule(
    Array.isArray(targets) && targets.every((t) => typeof t === "string"),
    "激将目标格式无效",
  );
  if (!resume) {
    requireRule(canJijiang(g, p) && g.turn === p.id && g.phase === "play", "现在不能发动激将");
    const target = otherTarget(g, p, targets, attackRange(g, p.id));
    requireAttackTarget(g, target.id);
    requireRule(g.slashUsed === 0 || equipped(g, p, "weapon") === "crossbow", "本阶段已使用过杀");
    need = "slash";
    use = "play";
  } else {
    requireRule(targets.length === 0 && resume.actor === p.id, "响应援助不能改变目标");
    requireRule(
      resume.kind === "respond" ||
        resume.kind === "collateral" ||
        (resume.kind === "weapon" && resume.weapon === "blade"),
      "当前不能请求援助",
    );
    if (!(resume.kind === "respond" || resume.kind === "collateral" || resume.kind === "weapon"))
      return;
    requireRule(!resume.aidTried, "本次用牌需求已经请求过援助");
    need = resume.kind === "respond" ? resume.need : "slash";
    requireRule(
      lordSkills(g) && p.role === "lord" && hasSkill(p, need === "slash" ? "jijiang" : "hujia"),
      "没有对应主公技能",
    );
    use = resume.kind === "respond" ? "response" : "forced";
    if (use === "forced") {
      const target = player(
        g,
        (resume as Extract<Pending, { kind: "weapon" | "collateral" }>).target,
      );
      requireRule(
        target.alive && target.id !== p.id && distance(g, p.id, target.id) <= attackRange(g, p.id),
        "目标超出距离",
      );
      requireAttackTarget(g, target.id);
      targets = [target.id];
    }
    resume.aidTried = true;
  }
  const faction = need === "slash" ? "蜀" : "魏";
  const order = aliveOrder(g).filter((id) => {
    const helper = player(g, id);
    return (
      id !== p.id && helper.general !== null && coreGeneral(helper.general).faction === faction
    );
  });
  if (!order.length) return;
  g.pending = {
    kind: "lordAid",
    actor: order[0],
    lord: p.id,
    need,
    use,
    targets: [...targets],
    order,
    index: 0,
    armorAttempted: false,
    resume,
  };
  note(
    g,
    `${p.name}发动${need === "slash" ? "激将" : "护驾"}，依次请求同势力角色提供${need === "slash" ? "杀" : "闪"}。`,
  );
}
function completeLordAid(
  g: Game,
  aid: Extract<Pending, { kind: "lordAid" }>,
  id: string | null,
  random: RandomIndex,
) {
  const lord = player(g, aid.lord),
    helper = player(g, aid.actor);
  g.pending = aid.resume;
  if (id === null) {
    requireRule(aid.need === "jink" && aid.resume?.kind === "respond", "援助响应无效");
    if (aid.resume?.kind === "respond") completeResponse(g, aid.resume);
  } else {
    requireRule(
      helper.hand.includes(id) && card(g, id).name === aid.need,
      "提供的援助牌类型不正确",
    );
    helper.hand.splice(helper.hand.indexOf(id), 1);
    lord.hand.push(id);
    if (aid.use === "play")
      play(g, lord, { type: "play", card: id, targets: aid.targets }, random, true);
    else if (aid.use === "forced") forcedSlash(g, lord, id, aid.targets[0], [], true);
    else respond(g, lord, id, [], random);
  }
  note(g, `${helper.name}为${lord.name}提供${aid.need === "slash" ? "杀" : "闪"}。`);
}
function canTakeDamageCard(g: Game, id: string) {
  return (
    g.processing.includes(id) &&
    (!g.virtual[id] || g.virtual[id].subcards.length > 0) &&
    g.virtual[id]?.originSkill !== "lijian"
  );
}
function aliveOrder(g: Game, start = g.turn) {
  const i = g.players.findIndex((p) => p.id === start);
  return [...g.players.slice(i), ...g.players.slice(0, i)].filter((p) => p.alive).map((p) => p.id);
}
export function distance(g: Game, from: string, to: string): number {
  if (from === to) return 0;
  const a = player(g, from),
    b = player(g, to);
  requireRule(a.alive && b.alive, "已阵亡角色没有距离");
  const living = g.players.filter((p) => p.alive),
    delta = Math.abs(living.indexOf(a) - living.indexOf(b));
  return Math.max(
    1,
    Math.min(delta, living.length - delta) -
      (a.equipment.offensive ? 1 : 0) +
      (b.equipment.defensive ? 1 : 0) -
      (hasSkill(a, "mashu") ? 1 : 0),
  );
}
export function attackRange(g: Game, id: string) {
  return weaponRange[equipped(g, player(g, id), "weapon") ?? ""] ?? 1;
}
function pull(g: Game, random: RandomIndex): string | null {
  if (!g.deck.length && g.discard.length) {
    g.deck = shuffled(g.discard, random);
    g.discard = [];
    note(g, "弃牌堆重新洗入摸牌堆。");
  }
  return g.deck.shift() ?? null;
}
function draw(g: Game, id: string, count: number, random: RandomIndex) {
  const p = player(g, id);
  for (let i = 0; i < count; i++) {
    const c = pull(g, random);
    if (c) p.hand.push(c);
  }
  note(g, `${p.name}摸牌。`);
}
function removeHand(g: Game, p: Player, id: string) {
  requireRule(p.hand.includes(id), "只能使用自己的手牌");
  if (g.turn === p.id && g.phase === "play" && card(g, id).name === "slash") g.slashPlayed = true;
  p.hand.splice(p.hand.indexOf(id), 1);
  g.processing.push(id);
}
function finishCard(g: Game, id: string) {
  const i = g.processing.indexOf(id);
  if (i >= 0) {
    g.processing.splice(i, 1);
    g.discard.push(...(g.virtual[id]?.subcards ?? [id]));
    delete g.virtual[id];
    if (g.convertedJudgments) delete g.convertedJudgments[id];
  }
}
function transferProcessing(g: Game, id: string) {
  const i = g.processing.indexOf(id);
  requireRule(i >= 0, "结算区缺牌");
  g.processing.splice(i, 1);
}
function discardZones(g: Game, p: Player) {
  for (const id of p.judging) if (g.convertedJudgments) delete g.convertedJudgments[id];
  g.discard.push(...p.hand, ...Object.values(p.equipment), ...p.judging);
  p.hand = [];
  p.equipment = {};
  p.judging = [];
}
function endGame(g: Game, winner: Game["winner"]) {
  g.status = "finished";
  g.winner = winner;
  g.pending = null;
  g.tasks = [];
  for (const id of [...g.processing]) finishCard(g, id);
  g.discard.push(...g.market);
  g.market = [];
  note(
    g,
    `对局结束：${winner === "lord" ? "主公与忠臣" : winner === "rebel" ? "反贼" : winner === "renegade" ? "内奸" : winner === "landlord" ? "地主" : winner === "farmers" ? "农民" : winner === "warm" ? "暖色方" : "冷色方"}获胜。`,
  );
}
function death(g: Game, victim: string, source: string | null, random: RandomIndex) {
  const p = player(g, victim);
  p.alive = false;
  discardZones(g, p);
  note(g, modeOf(g) === "identity" ? `${p.name}阵亡，身份为${p.role}。` : `${p.name}阵亡。`);
  const mode = modeOf(g),
    state = g.modeState;
  if (mode === "duel" && state) {
    if (p.general) (state.defeated ??= {})[p.id] = [...(state.defeated?.[p.id] ?? []), p.general];
    const replacement = state.reserves?.[p.id]?.shift();
    if (!replacement) {
      endGame(g, otherTeam(state.teams[p.id]));
      return;
    }
    (state.incarnations ??= {})[p.id] = (state.incarnations?.[p.id] ?? 0) + 1;
    p.general = replacement;
    p.sex = GENERAL_SEX[replacement];
    p.hp = p.maxHp = coreGeneral(replacement).hp;
    p.alive = true;
    // Choices and after-damage skills belong to the defeated general, not its successor.
    g.tasks = g.tasks.filter(
      (task) =>
        !("player" in task && task.player === p.id && task.kind !== "begin") &&
        !("target" in task && task.target === p.id),
    );
    if (g.turn === p.id) {
      for (const id of [...g.processing]) finishCard(g, id);
      g.discard.push(...g.market);
      g.market = [];
      g.tasks = [{ kind: "begin", player: nextLiving(g, p.id) }];
      g.pending = null;
    }
    draw(g, p.id, 4, random);
    note(g, `${p.name}换上${coreGeneral(replacement).name}，以完整体力和四张手牌继续。`);
    return;
  }
  const living = g.players.filter((p) => p.alive);
  if (mode !== "identity" && state) {
    const team = state.teams[p.id];
    if (mode === "landlord") {
      if (p.role === "lord") {
        endGame(g, "farmers");
        return;
      }
      if (!living.some((p) => p.role !== "lord")) {
        endGame(g, "landlord");
        return;
      }
      const teammate = living.find((p) => p.role !== "lord");
      if (teammate) g.pending = { kind: "gongku", actor: teammate.id };
      return;
    }
    if (
      (mode === "three-v-three" && state.leaders?.[team] === p.id) ||
      !living.some((p) => state.teams[p.id] === team)
    ) {
      endGame(g, otherTeam(team));
      return;
    }
    if (mode === "three-v-three" && source && player(g, source).alive) draw(g, source, 3, random);
    if (mode === "two-v-two") {
      const teammate = living.find((p) => state.teams[p.id] === team);
      if (teammate) draw(g, teammate.id, 1, random);
    }
    return;
  }
  if (p.role === "lord") {
    endGame(g, living.length === 1 && living[0].role === "renegade" ? "renegade" : "rebel");
    return;
  }
  if (!living.some((p) => p.role === "rebel" || p.role === "renegade")) {
    endGame(g, "lord");
    return;
  }
  if (source) {
    const killer = player(g, source);
    if (killer.alive) {
      if (p.role === "rebel") draw(g, source, 3, random);
      else if (p.role === "loyalist" && killer.role === "lord") {
        g.discard.push(...killer.hand, ...Object.values(killer.equipment));
        killer.hand = [];
        killer.equipment = {};
        note(g, "主公误杀忠臣，弃置全部手牌和装备。");
      }
    }
  }
}
function damage(
  g: Game,
  target: string,
  source: string | null,
  amount: number,
  cardName?: string,
  cause?: string,
) {
  const p = player(g, target);
  if (!p.alive) return;
  // A card continues resolving after its user dies, but later damage has no source.
  source = source && player(g, source).alive ? source : null;
  if (
    g.luoyi &&
    source === g.turn &&
    g.phase === "play" &&
    (cardName === "slash" || cardName === "duel")
  )
    amount++;
  p.hp -= amount;
  note(g, `${p.name}受到 ${amount} 点伤害，体力 ${p.hp}。`);
  if (cause && hasSkill(p, "jianxiong") && canTakeDamageCard(g, cause))
    g.tasks.unshift({ kind: "jianxiong", player: p.id, card: cause });
  // One classic Ganglie opportunity per damage event, after any dying rescue.
  if (hasSkill(p, "ganglie")) g.tasks.unshift({ kind: "ganglie", player: p.id, source });
  if (hasSkill(p, "fankui")) g.tasks.unshift({ kind: "fankui", player: p.id, source });
  if (hasSkill(p, "yiji")) g.tasks.unshift({ kind: "yiji", player: p.id, remaining: amount });
  enterDying(g, p, source);
}
function enterDying(g: Game, p: Player, source: string | null) {
  if (p.hp <= 0) {
    const order = aliveOrder(g);
    g.pending = {
      kind: "rescue",
      actor: order[0],
      victim: p.id,
      source,
      order,
      index: 0,
    };
  }
}
function heal(g: Game, p: Player, amount = 1) {
  const recovered = Math.min(p.maxHp - p.hp, amount);
  p.hp += recovered;
  note(g, `${p.name}回复 ${recovered} 点体力。`);
}
function nextLiving(g: Game, id: string) {
  return aliveOrder(g, id).find((x) => x !== id) ?? id;
}
function queueNextTurn(g: Game, ended: string) {
  // Identity saves keep the v5 task contract, including pauses for Biyue.
  g.tasks.unshift(
    modeOf(g) === "identity"
      ? { kind: "begin", player: nextLiving(g, ended) }
      : { kind: "nextTurn", player: ended },
  );
}
function scheduleNextTurn(g: Game, ended: string) {
  if (modeOf(g) !== "three-v-three" || !g.modeState) {
    g.tasks.unshift({ kind: "begin", player: nextLiving(g, ended) });
    return;
  }
  const state = g.modeState;
  state.acted = [...new Set([...(state.acted ?? []), ended])];
  const pair = (state.pair ?? []).filter((id) => player(g, id).alive && !state.acted!.includes(id));
  if (pair.length) {
    state.pair = pair.slice(1);
    g.tasks.unshift({ kind: "begin", player: pair[0] });
    return;
  }
  state.pair = [];
  let team = otherTeam(state.teams[ended]);
  const available = (t: Team) =>
    g.players
      .filter((p) => p.alive && state.teams[p.id] === t && !state.acted!.includes(p.id))
      .map((p) => p.id);
  if (!available(team).length) team = otherTeam(team);
  if (!available(team).length) {
    state.acted = [];
    team = otherTeam(state.teams[ended]);
  }
  state.activeTeam = team;
  g.pending = { kind: "teamTurn", actor: state.leaders![team]!, choices: available(team) };
}
function passLightning(g: Game, id: string, target: string) {
  const order = aliveOrder(g, target).slice(1);
  const recipient = order.find(
    (pid) => !player(g, pid).judging.some((cid) => card(g, cid).name === "lightning"),
  );
  if (recipient) {
    transferProcessing(g, id);
    player(g, recipient).judging.push(id);
    note(g, "闪电传至下一位可接收的角色。");
  }
}
function continueJudgment(
  g: Game,
  continuation: JudgmentContinuation,
  result: PlayingCard | null,
  random: RandomIndex,
) {
  g.pending = null;
  if (continuation.kind === "delayed") {
    const e = continuation.effect,
      delayed = card(g, e.card);
    if (!player(g, e.target).alive) return;
    if (delayed.name === "indulgence" && result && result.suit !== "heart") g.skipPlay = true;
    if (delayed.name === "lightning") {
      if (result?.suit === "spade" && result.rank >= 2 && result.rank <= 9)
        damage(g, e.target, null, 3, "lightning", e.card);
      else passLightning(g, e.card, e.target);
    }
  } else if (continuation.kind === "aidArmor") {
    g.pending = continuation.aid;
    if (result && isRed(result)) completeLordAid(g, continuation.aid, null, random);
  } else if (continuation.kind === "armor") {
    g.pending = continuation.response;
    if (result && isRed(result)) completeResponse(g, continuation.response);
  } else if (continuation.kind === "tieji") {
    continuation.effect.cannotJink = !!result && isRed(result);
    applyEffect(g, continuation.effect, random);
  } else if (continuation.kind === "ganglie") {
    if (
      result &&
      result.suit !== "heart" &&
      continuation.source &&
      player(g, continuation.actor).alive &&
      player(g, continuation.source).alive
    )
      g.pending = {
        kind: "ganglieCost",
        actor: continuation.source,
        source: continuation.actor,
      };
  } else if (result && isBlack(result) && player(g, continuation.actor).alive) {
    g.pending = { kind: "luoshen", actor: continuation.actor };
  }
}
function finishJudgment(g: Game, judgment: Judgment, take: boolean, random: RandomIndex) {
  const result = g.cards[judgment.card],
    who = player(g, judgment.who);
  transferProcessing(g, judgment.card);
  const luoshen = judgment.continuation.kind === "luoshen" && isBlack(result);
  if (who.alive && (take || luoshen)) who.hand.push(judgment.card);
  else g.discard.push(judgment.card);
  continueJudgment(g, judgment.continuation, result, random);
}
function nextRetrial(g: Game, judgment: Judgment, random: RandomIndex) {
  while (judgment.index < judgment.retrials.length) {
    const p = player(g, judgment.retrials[judgment.index]);
    if (p.alive && p.hand.length) {
      g.pending = { kind: "guicai", actor: p.id, judgment };
      return;
    }
    judgment.index++;
  }
  const who = player(g, judgment.who),
    result = g.cards[judgment.card];
  note(g, `${who.name}判定结果：${result.suit} ${result.rank}。`);
  if (who.alive && hasSkill(who, "tiandu")) g.pending = { kind: "tiandu", actor: who.id, judgment };
  else finishJudgment(g, judgment, false, random);
}
function startJudgment(
  g: Game,
  who: string,
  reason: Judgment["reason"],
  continuation: JudgmentContinuation,
  random: RandomIndex,
) {
  g.pending = null;
  const id = pull(g, random);
  if (!id) {
    continueJudgment(g, continuation, null, random);
    return;
  }
  g.processing.push(id);
  const result = g.cards[id];
  note(g, `${player(g, who).name}翻开判定牌：${result.suit} ${result.rank}。`);
  nextRetrial(
    g,
    {
      who,
      card: id,
      reason,
      continuation,
      retrials: aliveOrder(g).filter((id) => hasSkill(player(g, id), "guicai")),
      index: 0,
    },
    random,
  );
}
function nextYiji(g: Game, actor: string, remaining: number) {
  g.pending = remaining > 0 && player(g, actor).alive ? { kind: "yiji", actor, remaining } : null;
}
function applyEffect(g: Game, e: Effect, random: RandomIndex, canceled = false) {
  const p = player(g, e.target);
  if (!p.alive) return;
  const c = card(g, e.card),
    source = e.source ? player(g, e.source) : null;
  if (e.mode === "judgment") {
    if (canceled) {
      if (c.name === "lightning") passLightning(g, c.id, p.id);
      return;
    }
    startJudgment(
      g,
      p.id,
      c.name === "lightning" ? "lightning" : "indulgence",
      { kind: "delayed", effect: e },
      random,
    );
    return;
  }
  if (canceled) return;
  switch (c.name) {
    case "slash":
    case "savage_assault":
    case "archery_attack":
    case "duel": {
      if (!source) return;
      if (c.name === "duel" && !source.alive) return;
      if (
        c.name === "slash" &&
        hasSkill(p, "liuli") &&
        !e.liuliDone &&
        (p.hand.length || Object.keys(p.equipment).length)
      ) {
        g.pending = {
          kind: "liuli",
          actor: p.id,
          effect: { ...e, liuliDone: true },
        };
        return;
      }
      if (source.alive && c.name === "slash" && hasSkill(source, "tieji") && !e.tiejiDone) {
        g.pending = {
          kind: "tieji",
          actor: source.id,
          effect: { ...e, tiejiDone: true },
        };
        return;
      }
      if (
        c.name === "slash" &&
        source.alive &&
        !e.doubleSwordDone &&
        equipped(g, source, "weapon") === "double_sword" &&
        source.sex !== "none" &&
        p.sex !== "none" &&
        source.sex !== p.sex
      ) {
        g.pending = {
          kind: "weapon",
          weapon: "double_sword",
          actor: source.id,
          target: p.id,
          card: c.id,
          effect: { ...e, doubleSwordDone: true },
        };
        return;
      }
      const ignoreArmor = c.name === "slash" && equipped(g, source, "weapon") === "qinggang_sword";
      if (
        c.name === "slash" &&
        !ignoreArmor &&
        equipped(g, p, "armor") === "renwang_shield" &&
        isBlack(c)
      ) {
        note(g, "仁王盾令黑色杀无效。");
        return;
      }
      g.pending = {
        kind: "respond",
        actor: p.id,
        source: source.id,
        card: c.id,
        need: c.name === "duel" || c.name === "savage_assault" ? "slash" : "jink",
        duel: c.name === "duel",
        ignoreArmor,
        armorAttempted: false,
        remaining:
          (c.name === "slash" || c.name === "duel") && hasSkill(source, "wushuang") ? 2 : 1,
      };
      // Tieji prevents Jink, not armor cancellation or damage-stage weapons.
      if (c.name === "slash" && e.cannotJink) beforeSlashDamage(g, g.pending);
      return;
    }
    case "peach":
    case "god_salvation":
      if (p.hp < p.maxHp) heal(g, p);
      return;
    case "ex_nihilo":
      draw(g, p.id, 2, random);
      return;
    case "snatch":
    case "dismantlement":
      if (source?.alive && (p.hand.length || Object.keys(p.equipment).length || p.judging.length))
        g.pending = {
          kind: "choose",
          actor: source.id,
          target: p.id,
          mode: c.name,
        };
      return;
    case "amazing_grace":
      if (g.market.length) g.pending = { kind: "grace", actor: p.id };
      return;
    case "collateral":
      if (source?.alive && e.secondary && p.equipment.weapon && player(g, e.secondary).alive)
        g.pending = {
          kind: "collateral",
          actor: p.id,
          source: source.id,
          target: e.secondary,
          card: c.id,
        };
      if (g.pending?.kind === "collateral" && emptyKongcheng(player(g, g.pending.target)))
        pass(g, random);
      return;
    case "indulgence":
    case "lightning":
      transferProcessing(g, c.id);
      if (g.virtual[c.id]) {
        const physical = g.virtual[c.id].subcards[0];
        requireRule(
          c.name === "indulgence" && g.virtual[c.id].subcards.length === 1,
          "延时转换牌无效",
        );
        p.judging.push(physical);
        (g.convertedJudgments ??= {})[physical] = "indulgence";
        delete g.virtual[c.id];
      } else p.judging.push(c.id);
      return;
    default:
      throw new Error("该牌的效果尚未实现");
  }
}
function finishDiscardIfEmpty(g: Game, p: Player) {
  if (p.hand.length <= p.hp) g.tasks.unshift({ kind: "endTurn", player: p.id });
}
function queueJudgments(g: Game, p: Player) {
  const judgments = p.judging.splice(0).reverse();
  g.processing.push(...judgments);
  const jobs: Task[] = judgments.flatMap((id) => [
    {
      kind: "effect",
      source: null,
      target: p.id,
      card: id,
      mode: "judgment",
    } as Task,
    { kind: "finish", card: id },
  ]);
  g.tasks.unshift(...jobs, { kind: "draw", player: p.id }, { kind: "play", player: p.id });
}
function beginDiscard(g: Game, p: Player) {
  g.phase = "discard";
  if (hasSkill(p, "keji") && !g.slashPlayed) g.pending = { kind: "keji", actor: p.id };
  else finishDiscardIfEmpty(g, p);
}
function drain(g: Game, random: RandomIndex) {
  let steps = 0;
  while (!g.pending && g.status === "active" && (g.tasks.length || !player(g, g.turn).alive)) {
    if (++steps > 256) throw new Error("结算任务过多");
    // Reflected damage can kill the current player. Finish queued effects first.
    if (!g.tasks.length) queueNextTurn(g, g.turn);
    const task = g.tasks.shift()!;
    if (task.kind === "nextTurn") {
      scheduleNextTurn(g, task.player);
      continue;
    }
    if (task.kind === "endTurn") {
      const p = player(g, task.player);
      queueNextTurn(g, p.id);
      if (p.alive && hasSkill(p, "biyue")) g.pending = { kind: "biyue", actor: p.id };
      continue;
    }
    if (task.kind === "equip") {
      const p = player(g, task.player);
      if (p.alive) {
        if (p.equipment[task.slot]) g.discard.push(p.equipment[task.slot]!);
        transferProcessing(g, task.card);
        p.equipment[task.slot] = task.card;
      } else finishCard(g, task.card);
      continue;
    }
    if (task.kind === "damage") {
      damage(g, task.target, task.source, task.amount, task.cardName, task.cause);
      continue;
    }
    if (task.kind === "jianxiong") {
      if (player(g, task.player).alive && canTakeDamageCard(g, task.card))
        g.pending = {
          kind: "jianxiong",
          actor: task.player,
          damageCard: task.card,
        };
      continue;
    }
    if (task.kind === "fankui") {
      const source = task.source ? player(g, task.source) : null;
      if (
        player(g, task.player).alive &&
        source?.alive &&
        (source.hand.length || Object.keys(source.equipment).length)
      )
        g.pending = { kind: "fankui", actor: task.player, source: source.id };
      continue;
    }
    if (task.kind === "yiji") {
      nextYiji(g, task.player, task.remaining);
      continue;
    }
    if (task.kind === "ganglie") {
      if (player(g, task.player).alive)
        g.pending = {
          kind: "ganglie",
          actor: task.player,
          source: task.source,
        };
      continue;
    }
    if (task.kind === "finish") {
      finishCard(g, task.card);
      continue;
    }
    if (task.kind === "fanjianGive") {
      const target = player(g, task.player);
      if (target.alive) {
        // The classic FAQ keeps this card in Zhou Yu's hand during damage.
        // It may have been used for rescue or discarded to Ganglie meanwhile.
        const zones = [
          g.deck,
          g.discard,
          g.processing,
          g.market,
          ...g.players.flatMap((p) => [p.hand, p.judging]),
        ];
        const zone = zones.find((ids) => ids.includes(task.card));
        if (zone) zone.splice(zone.indexOf(task.card), 1);
        else {
          const holder = g.players.find((p) => Object.values(p.equipment).includes(task.card));
          requireRule(holder, "反间展示牌不在任何牌区");
          const slot = Object.entries(holder!.equipment).find(
            ([, id]) => id === task.card,
          )![0] as Slot;
          delete holder!.equipment[slot];
        }
        target.hand.push(task.card);
        note(g, `${target.name}获得反间展示的牌。`);
      }
      continue;
    }
    if (task.kind === "graceEnd") {
      g.discard.push(...g.market);
      g.market = [];
      continue;
    }
    if (task.kind === "graceStart") {
      for (let i = 0; i < task.count; i++) {
        const id = pull(g, random);
        if (id) g.market.push(id);
      }
      continue;
    }
    if (task.kind === "begin") {
      const p = player(g, task.player);
      if (!p.alive) {
        queueNextTurn(g, p.id);
        continue;
      }
      g.turn = p.id;
      g.phase = "resolving";
      g.slashUsed = 0;
      g.slashPlayed = false;
      g.luoyi = false;
      g.rendeGiven = 0;
      g.skillUses = [];
      g.skipPlay = false;
      note(g, `${p.name}的回合开始。`);
      if (modeOf(g) === "landlord" && p.role === "lord") draw(g, p.id, 1, random);
      g.tasks.unshift({ kind: "turnPhases", player: p.id });
      if (hasSkill(p, "luoshen")) g.pending = { kind: "luoshen", actor: p.id };
      else if (hasSkill(p, "guanxing")) g.pending = { kind: "guanxing", actor: p.id };
      continue;
    }
    if (task.kind === "turnPhases") {
      const p = player(g, task.player);
      if (!p.alive) continue;
      if (modeOf(g) !== "landlord") {
        queueJudgments(g, p);
        continue;
      }
      g.tasks.unshift({ kind: "judgePhase", player: p.id });
      if (
        p.role === "lord" &&
        p.judging.length > 0 &&
        p.hand.length + Object.keys(p.equipment).length >= 2
      )
        g.pending = { kind: "feiyang", actor: p.id };
      continue;
    }
    if (task.kind === "judgePhase") {
      const p = player(g, task.player);
      if (!p.alive) continue;
      queueJudgments(g, p);
      continue;
    }
    if (task.kind === "kurouDraw") {
      if (player(g, task.player).alive) draw(g, task.player, 2, random);
      else queueNextTurn(g, task.player);
      continue;
    }
    if (task.kind === "draw") {
      const p = player(g, task.player);
      if (p.alive) {
        const drawCount = g.modeState?.firstDrawPending ? 1 : 2;
        if (g.modeState?.firstDrawPending) g.modeState.firstDrawPending = false;
        if (hasSkill(p, "tuxi") && g.players.some((t) => t.alive && t.id !== p.id && t.hand.length))
          g.pending = { kind: "drawSkill", actor: p.id, skill: "tuxi", drawCount };
        else if (hasSkill(p, "luoyi"))
          g.pending = { kind: "drawSkill", actor: p.id, skill: "luoyi", drawCount };
        else if (hasSkill(p, "yingzi"))
          g.pending = { kind: "drawSkill", actor: p.id, skill: "yingzi", drawCount };
        else draw(g, p.id, drawCount, random);
      }
      continue;
    }
    if (task.kind === "play") {
      const p = player(g, task.player);
      if (!p.alive) {
        queueNextTurn(g, p.id);
        continue;
      }
      if (g.skipPlay) beginDiscard(g, p);
      else g.phase = "play";
      continue;
    }
    if (!player(g, task.target).alive) continue;
    const c = card(g, task.card);
    // Delayed tricks can be nullified when resolving, not when placed.
    if (c.name === "god_salvation" && player(g, task.target).hp >= player(g, task.target).maxHp)
      continue;
    if (
      !task.uncounterable &&
      (task.mode === "judgment" ||
        (!equipmentSlot(c.name) &&
          !["slash", "jink", "peach", "indulgence", "lightning"].includes(c.name)))
    ) {
      const order = aliveOrder(g);
      g.pending = {
        kind: "nullify",
        actor: order[0],
        order,
        index: 0,
        canceled: false,
        effect: task,
      };
    } else applyEffect(g, task, random);
  }
}

/** Trusted core setup only; online character selection is not connected. */
export function createGame(
  seats: {
    id: string;
    name: string;
    sex?: Player["sex"];
    general?: GeneralId;
  }[],
  includeEx = true,
  random: RandomIndex = uniformIndex,
  setup?: EngineSetup,
): Game {
  requireRule(
    new Set(seats.map((p) => p.id)).size === seats.length &&
      seats.every(
        (p) =>
          /^[a-zA-Z0-9_-]{1,64}$/.test(p.id) &&
          p.name.trim().length > 0 &&
          p.name.length <= 16 &&
          (p.sex === undefined || ["male", "female", "none"].includes(p.sex)),
      ),
    "座位或昵称无效",
  );
  const selected = seats.flatMap((p) => (p.general === undefined ? [] : [p.general]));
  requireRule(new Set(selected).size === selected.length, "武将不能重复");
  for (const id of selected) coreGeneral(id);
  // Only the trusted room initializer supplies a previously dealt seating/role
  // layout. Never accept this option from a client action.
  const mode = setup?.mode ?? "identity";
  requireRule(
    ["identity", "duel", "landlord", "two-v-two", "three-v-three"].includes(mode),
    "未知游戏模式",
  );
  requireRule(!setup?.deferStart || mode === "three-v-three", "只有三对三可先发牌再选择先行动阵营");
  if (mode !== "identity")
    requireRule(
      seats.length ===
        ({ duel: 2, landlord: 3, "two-v-two": 4, "three-v-three": 6 } as const)[mode],
      "模式人数不符",
    );
  const dual =
    setup?.dualRenegade ??
    (!!setup &&
      [6, 8].includes(seats.length) &&
      setup.roles.filter((r) => r === "renegade").length === 2);
  const expected = mode === "identity" ? identityRoles(seats.length, dual) : null;
  requireRule(
    !setup ||
      (setup.roles.length === seats.length &&
        setup.roles.every((r) => ["lord", "loyalist", "rebel", "renegade"].includes(r)) &&
        (!expected ||
          JSON.stringify([...setup.roles].sort()) === JSON.stringify([...expected].sort()))),
    "身份配比无效",
  );
  const roles = setup ? [...setup.roles] : shuffled(expected!, random),
    roster = setup ? seats : shuffled(seats, random);
  const first =
    setup?.first ??
    (mode === "identity"
      ? roster[roles.indexOf("lord")].id
      : mode === "three-v-three"
        ? (setup?.leaders?.warm ?? roster[0].id)
        : roster[0].id);
  requireRule(
    roster.some((p) => p.id === first),
    "先手座位无效",
  );
  if (mode === "identity")
    requireRule(roles[roster.findIndex((p) => p.id === first)] === "lord", "身份局由主公先开始");
  if (mode === "landlord")
    requireRule(
      roles.filter((r) => r === "lord").length === 1 &&
        roles.filter((r) => r === "rebel").length === 2 &&
        roles[roster.findIndex((p) => p.id === first)] === "lord",
      "斗地主须一地主二农民且地主先手",
    );
  if (mode === "two-v-two") requireRule(first === roster[0].id, "二对二从一号位开始");
  const teams: Record<string, Team> = setup?.teams
    ? { ...setup.teams }
    : Object.fromEntries(
        roster.map((p, i) => [
          p.id,
          mode === "duel"
            ? p.id === first
              ? "warm"
              : "cool"
            : roles[i] === "lord" || roles[i] === "loyalist"
              ? "warm"
              : "cool",
        ]),
      );
  if (mode !== "identity") {
    const warm = Object.values(teams).filter((t) => t === "warm").length;
    requireRule(
      Object.keys(teams).length === seats.length &&
        roster.every((p) => teams[p.id] === "warm" || teams[p.id] === "cool") &&
        warm === (mode === "duel" || mode === "landlord" ? 1 : seats.length / 2),
      "阵营配比无效",
    );
    if (mode === "landlord")
      requireRule(
        roster.every((p, i) => teams[p.id] === (roles[i] === "lord" ? "warm" : "cool")),
        "斗地主阵营与身份不符",
      );
    if (mode === "two-v-two")
      requireRule(
        teams[roster[0].id] === teams[roster[3].id] &&
          teams[roster[1].id] === teams[roster[2].id] &&
          teams[roster[0].id] !== teams[roster[1].id],
        "二对二须一四同队、二三同队",
      );
  }
  const leaders = setup?.leaders ? { ...setup.leaders } : undefined;
  if (mode === "three-v-three")
    requireRule(
      leaders?.warm &&
        leaders.cool &&
        leaders.warm !== leaders.cool &&
        teams[leaders.warm] === "warm" &&
        teams[leaders.cool] === "cool" &&
        [leaders.warm, leaders.cool].includes(first),
      "主帅或首行动者无效",
    );
  if (mode === "duel") {
    const reserves = roster.flatMap((p) => setup?.reserves?.[p.id] ?? []);
    requireRule(
      roster.every((p) => setup?.reserves?.[p.id]?.length === 2) &&
        new Set([...selected, ...reserves]).size === selected.length + reserves.length,
      "单挑须有各两名不重复的有序替补武将",
    );
    reserves.forEach(coreGeneral);
  }
  const players: Player[] = roster.map((seat, i) => {
    const general = seat.general ? coreGeneral(seat.general) : null;
    const bonus =
      mode === "identity"
        ? roles[i] === "lord" && seats.length >= 5
        : mode === "landlord"
          ? roles[i] === "lord"
          : mode === "three-v-three"
            ? leaders?.[teams[seat.id]] === seat.id
            : false;
    const maxHp = (general?.hp ?? 4) + (bonus ? 1 : 0);
    return {
      ...seat,
      role: roles[i],
      general: seat.general ?? null,
      sex: seat.general ? GENERAL_SEX[seat.general] : (seat.sex ?? "none"),
      hp: maxHp,
      maxHp,
      alive: true,
      hand: [],
      equipment: {},
      judging: [],
    };
  });
  const cards = createDeck(includeEx).filter(
    (c) => mode !== "three-v-three" || c.name !== "lightning",
  );
  const g: Game = {
    kind: "sanguosha",
    ruleset: mode === "identity" ? RULESET : MODE_RULESET,
    includeEx,
    ...(mode !== "identity"
      ? {
          mode,
          modeState: {
            teams,
            ...(leaders ? { leaders } : {}),
            ...(mode === "duel"
              ? { reserves: structuredClone(setup!.reserves!), defeated: {}, incarnations: {} }
              : {}),
            ...(mode === "three-v-three"
              ? {
                  acted: [],
                  activeTeam: teams[first],
                  pair: [],
                  ...(setup?.deferStart ? { prepared: true } : {}),
                }
              : {}),
            ...(["duel", "two-v-two"].includes(mode) ? { firstDrawPending: true } : {}),
          },
        }
      : {}),
    revision: 0,
    status: "active",
    players,
    cards: Object.fromEntries(cards.map((c) => [c.id, c])),
    virtual: {},
    deck: shuffled(
      cards.map((c) => c.id),
      random,
    ),
    discard: [],
    processing: [],
    market: [],
    turn: first,
    phase: "resolving",
    slashUsed: 0,
    slashPlayed: false,
    luoyi: false,
    rendeGiven: 0,
    skillUses: [],
    skipPlay: false,
    tasks: [],
    pending: null,
    winner: null,
    events: [],
    receipts: [],
  };
  for (const [index, p] of g.players.entries())
    draw(g, p.id, mode === "two-v-two" && index === 3 ? 5 : 4, random);
  if (!setup?.deferStart) {
    g.tasks.push({ kind: "begin", player: g.turn });
    drain(g, random);
  }
  return g;
}
/** Trusted room transition after both teams' initial hands and rank comparison. */
export function startPreparedGame(
  state: Game,
  first: string,
  random: RandomIndex = uniformIndex,
): Game {
  requireRule(
    modeOf(state) === "three-v-three" &&
      state.modeState?.prepared &&
      state.status === "active" &&
      state.revision === 0 &&
      state.phase === "resolving" &&
      !state.pending &&
      state.tasks.length === 0,
    "对局不是等待选择先手的三对三准备状态",
  );
  requireRule(
    [state.modeState?.leaders?.warm, state.modeState?.leaders?.cool].includes(first),
    "首次必须由所选阵营主帅行动",
  );
  const g = structuredClone(state);
  g.modeState!.prepared = false;
  g.modeState!.activeTeam = g.modeState!.teams[first];
  g.turn = first;
  g.tasks.push({ kind: "begin", player: first });
  drain(g, random);
  assertConservation(g);
  return g;
}
function otherTarget(g: Game, p: Player, targets: string[], maxDistance = Infinity) {
  requireRule(targets.length === 1, "需要一名目标");
  const t = player(g, targets[0]);
  requireRule(t.alive && t.id !== p.id, "目标须为其他存活角色");
  requireRule(distance(g, p.id, t.id) <= maxDistance, "目标超出距离");
  return t;
}
function emptyKongcheng(p: Player) {
  return hasSkill(p, "kongcheng") && p.hand.length === 0;
}
function requireAttackTarget(g: Game, id: string) {
  requireRule(!emptyKongcheng(player(g, id)), "空城角色不能成为杀或决斗的新目标");
}
function play(
  g: Game,
  p: Player,
  a: Extract<Action, { type: "play" }>,
  random: RandomIndex,
  aidValidated = false,
) {
  requireRule(!g.pending && g.phase === "play" && g.turn === p.id, "现在不是你的出牌时机");
  requireRule(typeof a.card === "string" && p.hand.includes(a.card), "只能使用自己的手牌");
  const c = card(g, a.card),
    targets = a.targets ?? [];
  requireRule(
    a.direction === undefined || a.direction === "clockwise" || a.direction === "counterclockwise",
    "结算方向无效",
  );
  requireRule(
    Array.isArray(targets) &&
      targets.every((t) => typeof t === "string") &&
      new Set(targets).size === targets.length,
    "目标格式无效",
  );
  const slot = equipmentSlot(c.name);
  let effectTargets: string[] = [];
  let secondary: string | undefined;
  if (slot) {
    requireRule(targets.length === 0, "装备不需要指定目标");
  } else if (c.name === "slash") {
    const maximum =
      !aidValidated && equipped(g, p, "weapon") === "halberd" && lastHand(g, p, c.id) ? 3 : 1;
    requireRule(targets.length >= 1 && targets.length <= maximum, "杀的目标数量无效");
    for (const target of targets) {
      otherTarget(g, p, [target], attackRange(g, p.id));
      if (!aidValidated) requireAttackTarget(g, target);
    }
    requireRule(
      g.slashUsed < (modeOf(g) === "landlord" && p.role === "lord" ? 2 : 1) ||
        equipped(g, p, "weapon") === "crossbow" ||
        hasSkill(p, "paoxiao"),
      "本阶段已使用过杀",
    );
    effectTargets = aliveOrder(g).filter((id) => targets.includes(id));
  } else if (c.name === "peach") {
    requireRule(targets.length === 0 && p.hp < p.maxHp, "桃只能用于受伤的自己");
    effectTargets = [p.id];
  } else if (c.name === "ex_nihilo" || c.name === "lightning") {
    requireRule(targets.length === 0, "该牌不需要指定目标");
    requireRule(
      c.name !== "lightning" || !p.judging.some((id) => card(g, id).name === "lightning"),
      "判定区已有闪电",
    );
    effectTargets = [p.id];
  } else if (
    ["savage_assault", "archery_attack", "god_salvation", "amazing_grace"].includes(c.name)
  ) {
    requireRule(targets.length === 0, "群体锦囊自动选择目标");
    const order = aliveOrder(g, p.id);
    const directional =
      modeOf(g) === "three-v-three" &&
      ["savage_assault", "archery_attack", "amazing_grace"].includes(c.name) &&
      a.direction === "counterclockwise"
        ? [order[0], ...order.slice(1).reverse()]
        : order;
    effectTargets = directional.filter(
      (id) => !["savage_assault", "archery_attack"].includes(c.name) || id !== p.id,
    );
  } else if (["duel", "indulgence", "snatch", "dismantlement"].includes(c.name)) {
    const t = otherTarget(
      g,
      p,
      targets,
      c.name === "snatch" && !hasSkill(p, "qicai") ? 1 : Infinity,
    );
    if (c.name === "duel") requireAttackTarget(g, t.id);
    requireRule(
      !(["snatch", "indulgence"].includes(c.name) && hasSkill(t, "qianxun")),
      "谦逊角色不能成为顺手牵羊或乐不思蜀的目标",
    );
    if (c.name === "indulgence")
      requireRule(
        !t.judging.some((id) => card(g, id).name === "indulgence"),
        "目标判定区已有乐不思蜀",
      );
    if (c.name === "snatch" || c.name === "dismantlement")
      requireRule(
        t.hand.length + Object.keys(t.equipment).length + t.judging.length > 0,
        "目标没有可选牌",
      );
    effectTargets = [t.id];
  } else if (c.name === "collateral") {
    requireRule(targets.length === 2, "借刀杀人需要两名目标");
    const holder = otherTarget(g, p, [targets[0]]),
      victim = player(g, targets[1]);
    requireRule(
      holder.equipment.weapon &&
        victim.alive &&
        victim.id !== holder.id &&
        !emptyKongcheng(victim) &&
        distance(g, holder.id, victim.id) <= attackRange(g, holder.id),
      "借刀目标无效",
    );
    effectTargets = [holder.id];
    secondary = victim.id;
  } else throw new Error("该牌只能在对应响应窗口使用");
  removeHand(g, p, c.id);
  recordPublicCard(
    g,
    slot ? "equip" : "play",
    p.id,
    slot ? [p.id] : [...effectTargets, ...(secondary ? [secondary] : [])],
    c,
  );
  note(g, `${p.name}使用${c.name}。`);
  if (slot) {
    if (hasSkill(p, "lianying") && p.hand.length === 0) {
      g.tasks.push({ kind: "equip", player: p.id, card: c.id, slot });
      return;
    }
    if (p.equipment[slot]) g.discard.push(p.equipment[slot]!);
    transferProcessing(g, c.id);
    p.equipment[slot] = c.id;
    return;
  }
  if (c.name === "slash") g.slashUsed++;
  g.tasks.push(
    ...(c.name === "amazing_grace"
      ? [{ kind: "graceStart" as const, count: effectTargets.length }]
      : []),
    ...effectTargets.map((target) => ({
      kind: "effect" as const,
      source: p.id,
      target,
      card: c.id,
      mode: "normal" as const,
      ...(secondary ? { secondary } : {}),
    })),
    ...(c.name === "amazing_grace" ? [{ kind: "graceEnd" as const }] : []),
    { kind: "finish", card: c.id },
  );
  offerJizhi(g, p, c.name);
}
function lastHand(g: Game, p: Player, id: string) {
  return p.hand.length === 1 && (g.virtual[id]?.fromHand ?? true);
}
function completeResponse(g: Game, pending: Extract<Pending, { kind: "respond" }>) {
  if (--pending.remaining > 0) {
    pending.armorAttempted = false;
    pending.aidTried = false;
    return;
  }
  if (pending.duel) {
    g.pending = {
      ...pending,
      actor: pending.source,
      source: pending.actor,
      remaining: hasSkill(player(g, pending.actor), "wushuang") ? 2 : 1,
      armorAttempted: false,
      aidTried: false,
    };
  } else if (pending.need === "jink") afterDodge(g, pending);
  else g.pending = null;
}
function afterDodge(g: Game, pending: Extract<Pending, { kind: "respond" }>) {
  g.pending = null;
  if (card(g, pending.card).name !== "slash") return;
  const source = player(g, pending.source),
    target = player(g, pending.actor);
  if (!source.alive || !target.alive) return;
  const weapon = equipped(g, source, "weapon");
  if (
    weapon === "blade" &&
    !emptyKongcheng(target) &&
    (source.hand.length > 0 || canJijiang(g, source)) &&
    distance(g, source.id, target.id) <= attackRange(g, source.id)
  )
    g.pending = {
      kind: "weapon",
      weapon,
      actor: source.id,
      target: target.id,
      card: pending.card,
    };
  if (weapon === "axe" && source.hand.length + Object.keys(source.equipment).length - 1 >= 2)
    g.pending = {
      kind: "weapon",
      weapon,
      actor: source.id,
      target: target.id,
      card: pending.card,
    };
}
function beforeSlashDamage(g: Game, pending: Extract<Pending, { kind: "respond" }>) {
  g.pending = null;
  const source = player(g, pending.source),
    target = player(g, pending.actor);
  const weapon = equipped(g, source, "weapon");
  if (source.alive && card(g, pending.card).name === "slash") {
    if (weapon === "kylin_bow" && (target.equipment.offensive || target.equipment.defensive)) {
      g.pending = {
        kind: "weapon",
        weapon,
        actor: source.id,
        target: target.id,
        card: pending.card,
      };
      return;
    }
    if (weapon === "ice_sword" && (target.hand.length || Object.keys(target.equipment).length)) {
      g.pending = {
        kind: "weapon",
        weapon,
        actor: source.id,
        target: target.id,
        card: pending.card,
      };
      return;
    }
  }
  damage(g, target.id, source.id, 1, card(g, pending.card).name, pending.card);
}
function forcedSlash(
  g: Game,
  p: Player,
  id: string,
  target: string,
  extras: string[],
  aidValidated = false,
) {
  requireRule(
    Array.isArray(extras) &&
      extras.every((x) => typeof x === "string") &&
      new Set([target, ...extras]).size === extras.length + 1,
    "附加目标无效",
  );
  // The Slash is still in hand here: last-hand status is checked before consumption.
  requireRule(
    extras.length === 0 ||
      (equipped(g, p, "weapon") === "halberd" && lastHand(g, p, id) && extras.length <= 2),
    "不能增加杀的目标",
  );
  for (const t of [target, ...extras]) {
    otherTarget(g, p, [t], attackRange(g, p.id));
    if (!aidValidated) requireAttackTarget(g, t);
  }
  removeHand(g, p, id);
  g.pending = null;
  const targets = aliveOrder(g).filter((x) => [target, ...extras].includes(x));
  recordPublicCard(g, "play", p.id, targets, card(g, id));
  g.tasks.unshift(
    ...targets.map((target) => ({
      kind: "effect" as const,
      source: p.id,
      target,
      card: id,
      mode: "normal" as const,
    })),
    { kind: "finish", card: id },
  );
}
function spear(g: Game, p: Player, a: Extract<Action, { type: "spear" }>, random: RandomIndex) {
  requireRule(equipped(g, p, "weapon") === "spear", "没有装备丈八蛇矛");
  requireRule(
    Array.isArray(a.cards) &&
      a.cards.length === 2 &&
      new Set(a.cards).size === 2 &&
      a.cards.every((id) => p.hand.includes(id)),
    "丈八需要两张不同的手牌",
  );
  const pending = g.pending;
  requireRule(
    !pending ||
      pending.kind === "collateral" ||
      (pending.kind === "respond" && pending.need === "slash") ||
      (pending.kind === "lordAid" && pending.need === "slash"),
    "当前不能将手牌当杀",
  );
  const parts = a.cards.map((id) => card(g, id));
  const id = `virtual-${g.revision}-${p.id}`;
  requireRule(!g.virtual[id], "虚拟牌编号冲突");
  g.virtual[id] = {
    id,
    name: "slash",
    suit: "none",
    color: parts.every(isRed) ? "red" : parts.every(isBlack) ? "black" : "none",
    rank: 0,
    ex: false,
    subcards: [...a.cards],
    fromHand: true,
  };
  for (const part of a.cards) p.hand.splice(p.hand.indexOf(part), 1);
  p.hand.push(id);
  if (pending) return respond(g, p, id, a.targets ?? [], random);
  else play(g, p, { type: "play", card: id, targets: a.targets, direction: a.direction }, random);
}
function convert(g: Game, p: Player, a: Extract<Action, { type: "convert" }>, random: RandomIndex) {
  requireRule(
    ["wusheng", "longdan", "qixi", "jijiu", "qingguo", "guose"].includes(a.skill) &&
      hasSkill(p, a.skill),
    "不能发动该技能",
  );
  const inHand = p.hand.includes(a.card);
  const slot = Object.entries(p.equipment).find(([, id]) => id === a.card)?.[0] as Slot | undefined;
  requireRule(inHand || (!["longdan", "qingguo"].includes(a.skill) && slot), "技能用牌区域无效");
  if (a.skill === "jijiu")
    requireRule(g.turn !== p.id && g.pending?.kind === "rescue", "急救只能在回合外救援时使用");
  const original = g.cards[a.card];
  requireRule(
    original &&
      (a.skill === "longdan"
        ? ["slash", "jink"].includes(original.name)
        : a.skill === "qixi" || a.skill === "qingguo"
          ? isBlack(original)
          : a.skill === "guose"
            ? original.suit === "diamond"
            : isRed(original)),
    "技能转换牌不合法",
  );
  const name =
    a.skill === "guose"
      ? "indulgence"
      : a.skill === "qingguo"
        ? "jink"
        : a.skill === "qixi"
          ? "dismantlement"
          : a.skill === "jijiu"
            ? "peach"
            : a.skill === "wusheng" || original.name === "jink"
              ? "slash"
              : "jink";
  const id = `virtual-${g.revision}-${p.id}`;
  requireRule(!g.virtual[id], "虚拟牌编号冲突");
  g.virtual[id] = {
    id,
    name,
    suit: original.suit,
    rank: original.rank,
    ex: false,
    color: isRed(original) ? "red" : "black",
    subcards: [a.card],
    fromHand: inHand,
  };
  // Remove equipment before validating range, distance, and weapon effects.
  if (inHand) p.hand.splice(p.hand.indexOf(a.card), 1);
  else delete p.equipment[slot!];
  p.hand.push(id);
  if (g.pending) respond(g, p, id, a.targets ?? [], random);
  else play(g, p, { type: "play", card: id, targets: a.targets, direction: a.direction }, random);
}
function activeSkill(
  g: Game,
  p: Player,
  a: Extract<Action, { type: "skill" }>,
  random: RandomIndex,
) {
  if (a.skill === "liuli") {
    const pending = g.pending;
    requireRule(pending?.kind === "liuli" && hasSkill(p, "liuli"), "现在不能发动流离");
    if (pending?.kind !== "liuli") return;
    const target = player(g, a.target);
    requireRule(
      target.alive && target.id !== p.id && target.id !== pending.effect.source,
      "流离目标无效",
    );
    discardCost(g, p, a.cards, 1);
    requireRule(distance(g, p.id, target.id) <= attackRange(g, p.id), "弃牌后流离目标超出攻击范围");
    requireAttackTarget(g, target.id);
    g.pending = null;
    applyEffect(g, { ...pending.effect, target: target.id }, random);
    return;
  }
  if (a.skill === "tuxi") {
    requireRule(
      g.pending?.kind === "drawSkill" && g.pending.skill === "tuxi" && hasSkill(p, "tuxi"),
      "现在不能发动突袭",
    );
    requireRule(
      Array.isArray(a.targets) &&
        a.targets.length >= 1 &&
        a.targets.length <= 2 &&
        new Set(a.targets).size === a.targets.length,
      "突袭需要一至两名不同目标",
    );
    const targets = a.targets.map((id) => otherTarget(g, p, [id]));
    requireRule(
      targets.every((t) => t.hand.length > 0),
      "突袭目标须有手牌",
    );
    g.pending = null;
    for (const id of aliveOrder(g).filter((id) => a.targets.includes(id))) {
      const target = player(g, id),
        index = random(target.hand.length);
      requireRule(
        Number.isInteger(index) && index >= 0 && index < target.hand.length,
        "随机结果无效",
      );
      p.hand.push(target.hand.splice(index, 1)[0]);
    }
    note(g, `${p.name}发动突袭，获得 ${targets.length} 张手牌。`);
    return;
  }
  requireRule(!g.pending && g.phase === "play" && g.turn === p.id, "现在不是你的出牌时机");
  if (a.skill === "rende") {
    requireRule(hasSkill(p, "rende"), "不能发动仁德");
    const target = otherTarget(g, p, [a.target]);
    requireRule(
      Array.isArray(a.cards) &&
        a.cards.length > 0 &&
        new Set(a.cards).size === a.cards.length &&
        a.cards.every((id) => p.hand.includes(id)),
      "仁德只能交出自己的不同手牌",
    );
    const before = g.rendeGiven ?? 0;
    for (const id of a.cards) {
      p.hand.splice(p.hand.indexOf(id), 1);
      target.hand.push(id);
    }
    g.rendeGiven = before + a.cards.length;
    note(g, `${p.name}发动仁德，交给${target.name}${a.cards.length}张手牌。`);
    if (before < 2 && g.rendeGiven >= 2) heal(g, p);
    return;
  }
  if (a.skill === "lijian") {
    requireRule(hasSkill(p, "lijian") && !g.skillUses.includes("lijian"), "本阶段不能发动离间");
    requireRule(
      Array.isArray(a.targets) && a.targets.length === 2 && new Set(a.targets).size === 2,
      "离间需要两名不同男性角色",
    );
    const [user, target] = a.targets.map((id) => otherTarget(g, p, [id]));
    requireRule(user.sex === "male" && target.sex === "male", "离间只能选择其他男性角色");
    requireAttackTarget(g, target.id);
    discardCost(g, p, a.cards, 1);
    g.skillUses.push("lijian");
    const id = `virtual-lijian-${g.revision}-${p.id}`;
    g.virtual[id] = {
      id,
      name: "duel",
      suit: "none",
      rank: 0,
      ex: false,
      color: "none",
      subcards: [],
      fromHand: false,
      originSkill: "lijian",
    };
    g.processing.push(id);
    g.tasks.push(
      {
        kind: "effect",
        source: user.id,
        target: target.id,
        card: id,
        mode: "normal",
        uncounterable: true,
      },
      { kind: "finish", card: id },
    );
    note(g, `${p.name}发动离间，由${user.name}对${target.name}决斗。`);
    return;
  }
  if (a.skill === "fanjian") {
    requireRule(
      hasSkill(p, "fanjian") && !g.skillUses.includes("fanjian") && p.hand.length > 0,
      "现在不能发动反间",
    );
    const target = otherTarget(g, p, [a.target]);
    g.skillUses.push("fanjian");
    g.pending = { kind: "fanjian", actor: target.id, source: p.id };
    note(g, `${p.name}发动反间，请${target.name}选择花色。`);
    return;
  }
  if (a.skill === "jieyin") {
    requireRule(hasSkill(p, "jieyin") && !g.skillUses.includes("jieyin"), "本阶段不能发动结姻");
    const target = otherTarget(g, p, [a.target]);
    requireRule(
      target.sex === "male" && target.hp < target.maxHp,
      "结姻目标须为受伤的其他男性角色",
    );
    discardCost(g, p, a.cards, 2, true);
    g.skillUses.push("jieyin");
    heal(g, p);
    heal(g, target);
    return;
  }
  requireRule(
    ["zhiheng", "qingnang", "kurou"].includes(a.skill) && hasSkill(p, a.skill),
    "不能发动该技能",
  );
  if (a.skill === "kurou") {
    // HP loss has no damage source or damage-trigger event. Rescue resolves before drawing.
    g.tasks.push({ kind: "kurouDraw", player: p.id });
    p.hp--;
    note(g, `${p.name}发动苦肉，失去 1 点体力。`);
    enterDying(g, p, null);
    return;
  }
  requireRule(!g.skillUses.includes(a.skill), "本阶段已发动该技能");
  if (a.skill === "zhiheng") {
    requireRule(Array.isArray(a.cards) && a.cards.length > 0, "制衡至少弃一张牌");
    discardCost(g, p, a.cards, a.cards.length);
    g.skillUses.push(a.skill);
    draw(g, p.id, a.cards.length, random);
  } else {
    const target = player(g, a.target);
    requireRule(target.alive && target.hp < target.maxHp, "青囊目标须为受伤的存活角色");
    discardCost(g, p, a.cards, 1, true);
    g.skillUses.push(a.skill);
    heal(g, target);
  }
}
function invoke(g: Game, p: Player, random: RandomIndex) {
  const pending = g.pending;
  if (pending?.kind === "jianxiong") {
    requireRule(canTakeDamageCard(g, pending.damageCard), "伤害牌已不在结算区");
    const virtual = g.virtual[pending.damageCard];
    if (virtual) {
      p.hand.push(...virtual.subcards);
      virtual.subcards = [];
    } else {
      transferProcessing(g, pending.damageCard);
      p.hand.push(pending.damageCard);
    }
    g.pending = null;
    note(g, `${p.name}发动奸雄，获得造成伤害的牌。`);
    return;
  }
  if (pending?.kind === "guanxing") {
    const cards: string[] = [];
    for (let i = 0; i < Math.min(5, g.players.filter((p) => p.alive).length); i++) {
      const id = pull(g, random);
      if (id) {
        cards.push(id);
        g.processing.push(id);
      }
    }
    g.pending = cards.length ? { kind: "guanxingArrange", actor: p.id, cards } : null;
    return;
  }
  if (pending?.kind === "biyue") {
    draw(g, p.id, 1, random);
    g.pending = null;
    return;
  }
  if (pending?.kind === "lossSkill") {
    draw(g, p.id, pending.skill === "lianying" ? 1 : 2, random);
    note(g, `${p.name}发动${pending.skill === "lianying" ? "连营" : "枭姬"}。`);
    finishLossChoice(g, pending);
    return;
  }
  if (pending?.kind === "jizhi") {
    draw(g, p.id, 1, random);
    if (pending.finishCard) finishCard(g, pending.finishCard);
    g.pending = pending.resume;
    note(g, `${p.name}发动集智。`);
    return;
  }
  if (pending?.kind === "tiandu") {
    finishJudgment(g, pending.judgment, true, random);
    return;
  }
  if (pending?.kind === "fankui") {
    const source = player(g, pending.source);
    requireRule(
      source.alive && (source.hand.length || Object.keys(source.equipment).length),
      "反馈来源没有可获得的牌",
    );
    g.pending = {
      kind: "choose",
      actor: p.id,
      target: source.id,
      mode: "fankui",
    };
    return;
  }
  if (pending?.kind === "yiji") {
    const cards: string[] = [];
    for (let i = 0; i < 2; i++) {
      const id = pull(g, random);
      if (id) {
        cards.push(id);
        p.hand.push(id);
      }
    }
    note(g, `${p.name}发动遗计，私下查看新牌。`);
    if (cards.length)
      g.pending = {
        kind: "yijiGive",
        actor: p.id,
        cards,
        remaining: pending.remaining,
      };
    else nextYiji(g, p.id, pending.remaining - 1);
    return;
  }
  if (pending?.kind === "luoshen") {
    startJudgment(g, p.id, "luoshen", { kind: "luoshen", actor: p.id }, random);
    return;
  }
  if (pending?.kind === "ganglie") {
    startJudgment(
      g,
      p.id,
      "ganglie",
      { kind: "ganglie", actor: p.id, source: pending.source },
      random,
    );
    return;
  }
  if (pending?.kind === "tieji") {
    startJudgment(g, p.id, "tieji", { kind: "tieji", effect: pending.effect }, random);
    return;
  }
  if (pending?.kind === "keji") {
    g.pending = null;
    note(g, `${p.name}发动克己，跳过弃牌。`);
    queueNextTurn(g, p.id);
    return;
  }
  if (pending?.kind === "drawSkill" && pending.skill === "luoyi") {
    g.pending = null;
    g.luoyi = true;
    draw(g, p.id, Math.max(0, (pending.drawCount ?? 2) - 1), random);
    note(g, `${p.name}发动裸衣。`);
    return;
  }
  if (pending?.kind === "drawSkill" && pending.skill === "yingzi") {
    g.pending = null;
    draw(g, p.id, (pending.drawCount ?? 2) + 1, random);
    note(g, `${p.name}发动英姿，额外摸一张牌。`);
    return;
  }
  requireRule(pending?.kind === "weapon", "现在没有可发动的武器");
  if (pending?.kind !== "weapon") return;
  if (pending.weapon === "double_sword") {
    const target = player(g, pending.target);
    if (target.hand.length)
      g.pending = {
        kind: "doubleSword",
        actor: target.id,
        source: p.id,
        effect: pending.effect!,
      };
    else {
      g.pending = null;
      draw(g, p.id, 1, random);
      applyEffect(g, pending.effect!, random);
    }
    note(g, "发动雌雄双股剑。");
    return;
  }
  if (pending.weapon === "ice_sword") {
    g.pending = {
      kind: "iceDiscard",
      actor: p.id,
      target: pending.target,
      remaining: 2,
    };
    note(g, "寒冰剑防止本次伤害，改为依次弃牌。");
    return;
  }
  throw new Error("此武器需要提交出牌或弃牌选择");
}
function discardCost(
  g: Game,
  p: Player,
  ids: string[],
  count: number,
  handOnly = false,
  excluded?: string,
) {
  requireRule(
    Array.isArray(ids) &&
      ids.length === count &&
      new Set(ids).size === count &&
      ids.every(
        (id) =>
          typeof id === "string" &&
          id !== excluded &&
          (p.hand.includes(id) || (!handOnly && Object.values(p.equipment).includes(id))),
      ),
    "弃牌费用无效",
  );
  for (const id of ids) {
    const i = p.hand.indexOf(id);
    if (i >= 0) p.hand.splice(i, 1);
    else {
      const slot = Object.entries(p.equipment).find(([, v]) => v === id)![0] as Slot;
      delete p.equipment[slot];
    }
    g.discard.push(id);
  }
}
function respond(
  g: Game,
  p: Player,
  id: string,
  extras: string[] = [],
  random: RandomIndex = uniformIndex,
) {
  const pending = g.pending!;
  if (pending.kind === "lordAid") {
    requireRule(Array.isArray(extras) && extras.length === 0, "援助者不能改变原目标");
    completeLordAid(g, pending, id, random);
    return;
  }
  if (pending.kind === "guicai") {
    requireRule(
      p.hand.includes(id) && !!g.cards[id] && Array.isArray(extras) && extras.length === 0,
      "鬼才只能使用一张手牌改判",
    );
    p.hand.splice(p.hand.indexOf(id), 1);
    transferProcessing(g, pending.judgment.card);
    g.discard.push(pending.judgment.card);
    g.processing.push(id);
    pending.judgment.card = id;
    pending.judgment.index++;
    note(g, `${p.name}发动鬼才，替换判定牌。`);
    nextRetrial(g, pending.judgment, random);
    return;
  }

  requireRule(p.hand.includes(id), "只能使用自己的手牌");
  const c = card(g, id);
  const expected =
    pending.kind === "nullify"
      ? "nullification"
      : pending.kind === "rescue"
        ? "peach"
        : pending.kind === "respond"
          ? pending.need
          : pending.kind === "collateral" ||
              (pending.kind === "weapon" && pending.weapon === "blade")
            ? "slash"
            : null;
  requireRule(expected && c.name === expected, "响应牌类型不正确");
  if (pending.kind === "collateral" || (pending.kind === "weapon" && pending.weapon === "blade")) {
    forcedSlash(g, p, id, pending.target, extras);
    note(g, `${p.name}应要求使用杀。`);
    return;
  }
  requireRule(Array.isArray(extras) && extras.length === 0, "本次响应不能指定目标");
  removeHand(g, p, id);
  const targets =
    pending.kind === "respond"
      ? [pending.source]
      : pending.kind === "nullify"
        ? [pending.effect.target]
        : pending.kind === "rescue"
          ? [pending.victim]
          : [];
  recordPublicCard(g, "respond", p.id, targets, c);
  const holdForLianying = hasSkill(p, "lianying") && p.hand.length === 0;
  // A triggering Nullification stays out of reshuffles until its Jizhi window ends.
  if (!(pending.kind === "nullify" && hasSkill(p, "jizhi")) && !holdForLianying) finishCard(g, id);
  note(g, `${p.name}响应${c.name}。`);
  if (pending.kind === "nullify") {
    pending.canceled = !pending.canceled;
    pending.order = aliveOrder(g);
    pending.index = 0;
    pending.actor = pending.order[0];
    offerJizhi(g, p, c.name);
    if (g.pending?.kind === "jizhi") g.pending.finishCard = id;
    return holdForLianying ? id : undefined;
  }
  if (pending.kind === "rescue") {
    const victim = player(g, pending.victim);
    const bonus =
      lordSkills(g) &&
      victim.role === "lord" &&
      hasSkill(victim, "jiuyuan") &&
      p.id !== victim.id &&
      p.general !== null &&
      coreGeneral(p.general).faction === "吴";
    heal(g, victim, bonus ? 2 : 1);
    if (victim.hp > 0) g.pending = null;
    return holdForLianying ? id : undefined;
  }
  if (pending.kind === "respond") {
    completeResponse(g, pending);
    return holdForLianying ? id : undefined;
  }
}
function pass(g: Game, random: RandomIndex) {
  const pending = g.pending!;
  if (pending.kind === "feiyang" || pending.kind === "gongku") {
    g.pending = null;
    return;
  }
  if (pending.kind === "lordAid") {
    do {
      pending.index++;
    } while (
      pending.index < pending.order.length &&
      !player(g, pending.order[pending.index]).alive
    );
    if (pending.index < pending.order.length) {
      pending.actor = pending.order[pending.index];
      pending.armorAttempted = false;
    } else g.pending = pending.resume;
    return;
  }
  if (pending.kind === "jianxiong") {
    g.pending = null;
    return;
  }
  if (pending.kind === "liuli") {
    g.pending = null;
    applyEffect(g, pending.effect, random);
    return;
  }
  if (pending.kind === "guanxing" || pending.kind === "biyue") {
    g.pending = null;
    return;
  }
  if (pending.kind === "lossSkill") {
    finishLossChoice(g, pending);
    return;
  }
  if (pending.kind === "guicai") {
    pending.judgment.index++;
    nextRetrial(g, pending.judgment, random);
    return;
  }
  if (pending.kind === "tiandu") {
    finishJudgment(g, pending.judgment, false, random);
    return;
  }
  if (pending.kind === "yiji") {
    nextYiji(g, pending.actor, pending.remaining - 1);
    return;
  }
  if (pending.kind === "luoshen" || pending.kind === "fankui") {
    g.pending = null;
    return;
  }

  if (pending.kind === "jizhi") {
    if (pending.finishCard) finishCard(g, pending.finishCard);
    g.pending = pending.resume;
    return;
  }
  if (pending.kind === "ganglie" || pending.kind === "ganglieCost") {
    g.pending = null;
    if (pending.kind === "ganglieCost") damage(g, pending.actor, pending.source, 1);
    return;
  }
  if (pending.kind === "tieji") {
    g.pending = null;
    applyEffect(g, pending.effect, random);
    return;
  }
  if (pending.kind === "drawSkill") {
    g.pending = null;
    draw(g, pending.actor, pending.drawCount ?? 2, random);
    return;
  }
  if (pending.kind === "keji") {
    g.pending = null;
    finishDiscardIfEmpty(g, player(g, pending.actor));
    return;
  }
  if (pending.kind === "nullify") {
    if (++pending.index < pending.order.length) {
      pending.actor = pending.order[pending.index];
      return;
    }
    g.pending = null;
    applyEffect(g, pending.effect, random, pending.canceled);
    return;
  }
  if (pending.kind === "rescue") {
    if (++pending.index < pending.order.length) {
      pending.actor = pending.order[pending.index];
      return;
    }
    g.pending = null;
    death(g, pending.victim, pending.source, random);
    return;
  }
  if (pending.kind === "respond") {
    beforeSlashDamage(g, pending);
    return;
  }
  if (pending.kind === "weapon") {
    g.pending = null;
    if (pending.weapon === "double_sword") applyEffect(g, pending.effect!, random);
    if (pending.weapon === "kylin_bow" || pending.weapon === "ice_sword")
      damage(g, pending.target, pending.actor, 1, "slash", pending.card);
    return;
  }
  if (pending.kind === "doubleSword") {
    g.pending = null;
    draw(g, pending.source, 1, random);
    applyEffect(g, pending.effect, random);
    return;
  }
  if (pending.kind === "collateral") {
    g.pending = null;
    const p = player(g, pending.actor),
      weapon = p.equipment.weapon;
    if (weapon) {
      delete p.equipment.weapon;
      player(g, pending.source).hand.push(weapon);
    }
    return;
  }
  throw new Error("此选择不能跳过");
}
function choose(g: Game, p: Player, a: Extract<Action, { type: "choose" }>, random: RandomIndex) {
  const pending = g.pending;
  requireRule(
    pending?.kind === "choose" ||
      pending?.kind === "iceDiscard" ||
      (pending?.kind === "weapon" && pending.weapon === "kylin_bow"),
    "当前不需要选牌",
  );
  if (pending?.kind !== "choose" && pending?.kind !== "iceDiscard" && pending?.kind !== "weapon")
    return;
  const t = player(g, pending.target);
  if (pending.kind === "weapon")
    requireRule(
      a.zone === "equipment" &&
        (a.card === t.equipment.offensive || a.card === t.equipment.defensive) &&
        typeof a.card === "string",
      "麒麟弓只能弃置目标坐骑",
    );
  if (pending.kind === "iceDiscard")
    requireRule(a.zone === "hand" || a.zone === "equipment", "寒冰剑不能弃判定区的牌");
  if (pending.kind === "choose" && pending.mode === "fankui")
    requireRule(
      t.alive && (a.zone === "hand" || a.zone === "equipment"),
      "反馈只能获得来源的手牌或装备",
    );
  let selected: string;
  if (a.zone === "hand") {
    requireRule(a.card === undefined && t.hand.length > 0, "暗手牌只允许随机选择");
    const index = random(t.hand.length);
    requireRule(
      Number.isInteger(index) && index >= 0 && index < t.hand.length,
      "Invalid random index",
    );
    selected = t.hand.splice(index, 1)[0];
  } else if (a.zone === "equipment") {
    const entry = Object.entries(t.equipment).find(([, id]) => id === a.card);
    requireRule(entry, "装备不存在");
    selected = entry![1];
    delete t.equipment[entry![0] as Slot];
  } else if (a.zone === "judging") {
    requireRule(typeof a.card === "string" && t.judging.includes(a.card), "判定牌不存在");
    selected = a.card!;
    t.judging.splice(t.judging.indexOf(selected), 1);
    if (g.convertedJudgments) delete g.convertedJudgments[selected];
  } else throw new Error("区域无效");
  if (pending.kind === "weapon") {
    g.discard.push(selected);
    g.pending = null;
    note(g, "麒麟弓弃置坐骑。");
    g.tasks.unshift({
      kind: "damage",
      target: t.id,
      source: p.id,
      amount: 1,
      cardName: "slash",
      cause: pending.card,
    });
    return;
  }
  if (pending.kind === "iceDiscard") {
    g.discard.push(selected);
    pending.remaining--;
    note(g, "寒冰剑弃置一张牌。");
    if (pending.remaining === 0 || t.hand.length + Object.keys(t.equipment).length === 0)
      g.pending = null;
    return;
  }
  if (pending.mode === "snatch" || pending.mode === "fankui") p.hand.push(selected);
  else g.discard.push(selected);
  note(
    g,
    pending.mode === "snatch" || pending.mode === "fankui"
      ? `${p.name}获得目标的一张牌。`
      : `${p.name}弃置目标的一张牌。`,
  );
  g.pending = null;
}
/** Pure transition. Invalid/stale requests throw without changing the input state. */
export function applyAction(
  state: Game,
  actor: string,
  action: Action,
  envelope: Envelope,
  random: RandomIndex = uniformIndex,
): Game {
  requireRule(
    envelope &&
      typeof envelope.requestId === "string" &&
      /^[a-zA-Z0-9_-]{10,80}$/.test(envelope.requestId),
    "请求编号无效",
  );
  requireRule(
    modeOf(state) === "identity" ? state.ruleset === RULESET : state.ruleset === MODE_RULESET,
    "不支持的规则版本",
  );
  player(state, actor);
  if (state.receipts.some((r) => r.actor === actor && r.id === envelope.requestId)) return state;
  requireRule(
    Number.isSafeInteger(envelope.revision) && envelope.revision === state.revision,
    "房间状态已更新，请重试",
  );
  requireRule(state.status === "active", "对局已结束");
  requireRule(
    action && typeof action === "object" && typeof action.type === "string",
    "动作格式无效",
  );
  const g = structuredClone(state),
    p = player(g, actor);
  let responseFinish: string | undefined;
  requireRule(p.alive, "已阵亡角色不能行动");
  if (g.pending) requireRule(g.pending.actor === actor, "请等待当前响应者");
  if (action.type === "team-turn") {
    const pending = g.pending;
    requireRule(
      modeOf(g) === "three-v-three" &&
        pending?.kind === "teamTurn" &&
        pending.choices.includes(action.player),
      "请选择本方未行动的角色",
    );
    if (pending?.kind === "teamTurn") {
      const state = g.modeState!,
        team = state.teams[action.player];
      state.pair =
        action.player === state.leaders?.[team]
          ? []
          : pending.choices.filter((id) => id !== action.player && id !== state.leaders?.[team]);
      state.activeTeam = team;
      g.pending = null;
      g.tasks.unshift({ kind: "begin", player: action.player });
    }
  } else if (action.type === "feiyang") {
    requireRule(
      g.pending?.kind === "feiyang" &&
        modeOf(g) === "landlord" &&
        p.role === "lord" &&
        p.judging.includes(action.card),
      "飞扬只能移除自己的一张判定牌",
    );
    discardCost(g, p, action.cards, 2);
    p.judging.splice(p.judging.indexOf(action.card), 1);
    g.discard.push(action.card);
    if (g.convertedJudgments) delete g.convertedJudgments[action.card];
    g.pending = null;
    note(g, `${p.name}发动飞扬，弃两张牌移除一张判定牌。`);
  } else if (action.type === "mode-choice") {
    requireRule(
      g.pending?.kind === "gongku" &&
        modeOf(g) === "landlord" &&
        ["heal", "draw"].includes(action.choice),
      "当前没有共苦选择",
    );
    g.pending = null;
    if (action.choice === "heal") heal(g, p, 1);
    else draw(g, p.id, 2, random);
    note(g, `${p.name}发动共苦。`);
  } else if (action.type === "lord-aid") beginLordAid(g, p, action.targets);
  else if (action.type === "play") play(g, p, action, random);
  else if (action.type === "spear") responseFinish = spear(g, p, action, random);
  else if (action.type === "convert") convert(g, p, action, random);
  else if (action.type === "skill") activeSkill(g, p, action, random);
  else if (action.type === "arrange") {
    const pending = g.pending;
    requireRule(pending?.kind === "guanxingArrange", "现在不能安排观星牌");
    if (pending?.kind === "guanxingArrange") {
      requireRule(Array.isArray(action.top) && Array.isArray(action.bottom), "观星顺序格式无效");
      const ids = [...action.top, ...action.bottom];
      requireRule(
        ids.length === pending.cards.length &&
          new Set(ids).size === ids.length &&
          ids.every((id) => pending.cards.includes(id)),
        "观星须将所有牌恰好安排一次",
      );
      for (const id of ids) transferProcessing(g, id);
      g.deck = [...action.top, ...g.deck, ...action.bottom];
      g.pending = null;
      note(g, `${p.name}完成观星。`);
    }
  } else if (action.type === "suit") {
    const pending = g.pending;
    requireRule(pending?.kind === "fanjian", "现在不需要选择花色");
    requireRule(["spade", "heart", "club", "diamond"].includes(action.suit), "花色无效");
    if (pending?.kind === "fanjian") {
      const source = player(g, pending.source);
      requireRule(source.alive && source.hand.length > 0, "反间来源没有手牌");
      const index = random(source.hand.length);
      requireRule(
        Number.isInteger(index) && index >= 0 && index < source.hand.length,
        "随机结果无效",
      );
      const id = source.hand[index];
      // Original classic physical timing: reveal in source hand, damage/rescue, obtain.
      g.tasks.unshift({ kind: "fanjianGive", player: p.id, card: id });
      g.pending = null;
      const result = card(g, id);
      note(
        g,
        `${p.name}选择 ${action.suit}，反间展示 ${result.suit} ${result.rank} ${result.name}。`,
      );
      if (result.suit !== action.suit) damage(g, p.id, source.id, 1);
    }
  } else if (action.type === "give") {
    const pending = g.pending;
    requireRule(pending?.kind === "yijiGive", "现在不能分配遗计牌");
    if (pending?.kind === "yijiGive") {
      const target = player(g, action.target);
      requireRule(
        target.alive && pending.cards.includes(action.card) && p.hand.includes(action.card),
        "只能将本次遗计的新牌交给存活角色",
      );
      p.hand.splice(p.hand.indexOf(action.card), 1);
      target.hand.push(action.card);
      pending.cards.splice(pending.cards.indexOf(action.card), 1);
      note(g, `${p.name}将一张遗计牌交给${target.name}。`);
      if (!pending.cards.length) nextYiji(g, p.id, pending.remaining - 1);
    }
  } else if (action.type === "invoke") invoke(g, p, random);
  else if (action.type === "respond") {
    requireRule(g.pending, "没有响应窗口");
    responseFinish = respond(g, p, action.card, action.targets ?? [], random);
  } else if (action.type === "pass") {
    requireRule(g.pending, "没有响应窗口");
    pass(g, random);
  } else if (action.type === "choose") choose(g, p, action, random);
  else if (action.type === "take") {
    requireRule(
      g.pending?.kind === "grace" && g.market.includes(action.card),
      "不能选择这张五谷牌",
    );
    g.market.splice(g.market.indexOf(action.card), 1);
    p.hand.push(action.card);
    g.pending = null;
  } else if (action.type === "armor") {
    const pending = g.pending;
    if (pending?.kind === "lordAid") {
      requireRule(
        pending.need === "jink" &&
          !pending.armorAttempted &&
          equipped(g, p, "armor") === "eight_diagram",
        "不能为护驾发动八卦阵",
      );
      pending.armorAttempted = true;
      startJudgment(g, p.id, "armor", { kind: "aidArmor", aid: pending }, random);
    } else {
      requireRule(
        pending?.kind === "respond" &&
          pending.need === "jink" &&
          !pending.ignoreArmor &&
          !pending.armorAttempted &&
          equipped(g, p, "armor") === "eight_diagram",
        "不能发动八卦阵",
      );
      if (pending?.kind === "respond") {
        pending.armorAttempted = true;
        startJudgment(g, p.id, "armor", { kind: "armor", response: pending }, random);
      }
    }
  } else if (action.type === "end") {
    requireRule(!g.pending && g.turn === actor && g.phase === "play", "现在不能结束出牌");
    beginDiscard(g, p);
  } else if (action.type === "discard") {
    const pending = g.pending;
    if (pending?.kind === "ganglieCost") {
      discardCost(g, p, action.cards, 2, true);
      note(g, `${p.name}弃置两张手牌，免受刚烈伤害。`);
      g.pending = null;
    } else if (pending?.kind === "doubleSword") {
      discardCost(g, p, action.cards, 1, true);
      g.pending = null;
      applyEffect(g, pending.effect, random);
    } else if (pending?.kind === "weapon" && pending.weapon === "axe") {
      discardCost(g, p, action.cards, 2, false, p.equipment.weapon);
      g.pending = null;
      note(g, "贯石斧强制命中。");
      g.tasks.unshift({
        kind: "damage",
        target: pending.target,
        source: p.id,
        amount: 1,
        cardName: "slash",
        cause: pending.card,
      });
    } else {
      requireRule(!g.pending && g.turn === actor && g.phase === "discard", "现在不是弃牌阶段");
      requireRule(
        Array.isArray(action.cards) &&
          new Set(action.cards).size === action.cards.length &&
          action.cards.length === Math.max(0, p.hand.length - p.hp) &&
          action.cards.every((id) => p.hand.includes(id)),
        "必须弃至当前体力值张手牌",
      );
      for (const id of action.cards) {
        p.hand.splice(p.hand.indexOf(id), 1);
        g.discard.push(id);
      }
      g.tasks.push({ kind: "endTurn", player: p.id });
    }
  } else throw new Error("未知动作");
  offerLossSkills(
    g,
    state.players,
    responseFinish ? { actor, card: responseFinish } : undefined,
    state.modeState?.incarnations,
  );
  drain(g, random);
  g.revision++;
  g.receipts.push({ actor, id: envelope.requestId });
  g.receipts = g.receipts.slice(-256);
  assertConservation(g);
  return g;
}
/** Use an allowlist: no deck identities/order, receipts, tasks or opponent hand IDs. */
export function project(g: Game, viewer: string) {
  player(g, viewer);
  const pending = g.pending;
  const prompt = pending
    ? {
        kind: pending.kind,
        actor: pending.actor,
        ...(pending.kind === "teamTurn" ? { choices: [...pending.choices] } : {}),
        ...(pending.kind === "lordAid"
          ? {
              lord: pending.lord,
              need: pending.need,
              use: pending.use,
              targets: [...pending.targets],
              armorAllowed:
                pending.need === "jink" &&
                !pending.armorAttempted &&
                equipped(g, player(g, pending.actor), "armor") === "eight_diagram",
              ...(pending.resume && "card" in pending.resume
                ? { card: card(g, pending.resume.card) }
                : {}),
            }
          : {}),
        ...(pending.kind === "jianxiong" ? { damageCard: card(g, pending.damageCard) } : {}),
        ...(pending.kind === "respond" || pending.kind === "collateral" || pending.kind === "weapon"
          ? { aidTried: pending.aidTried ?? false }
          : {}),
        ...(pending.kind === "liuli"
          ? {
              source: pending.effect.source,
              card: card(g, pending.effect.card),
            }
          : {}),
        ...(pending.kind === "guanxingArrange"
          ? {
              cardCount: pending.cards.length,
              cards: viewer === pending.actor ? pending.cards.map((id) => card(g, id)) : null,
            }
          : {}),
        ...(pending.kind === "lossSkill"
          ? { skill: pending.skill, remaining: pending.remaining }
          : {}),
        ...(pending.kind === "guicai" || pending.kind === "tiandu"
          ? {
              target: pending.judgment.who,
              reason: pending.judgment.reason,
              card: card(g, pending.judgment.card),
            }
          : {}),
        ...(pending.kind === "yiji" || pending.kind === "yijiGive"
          ? { remaining: pending.remaining }
          : {}),
        ...(pending.kind === "yijiGive"
          ? {
              cardCount: pending.cards.length,
              cards: viewer === pending.actor ? pending.cards.map((id) => card(g, id)) : null,
            }
          : {}),
        ...(pending.kind === "drawSkill"
          ? { skill: pending.skill, drawCount: pending.drawCount ?? 2 }
          : {}),
        ...(pending.kind === "ganglie" ||
        pending.kind === "ganglieCost" ||
        pending.kind === "fanjian" ||
        pending.kind === "fankui"
          ? { source: pending.source }
          : {}),
        ...(pending.kind === "tieji"
          ? {
              target: pending.effect.target,
              card: card(g, pending.effect.card),
            }
          : {}),
        ...(pending.kind === "respond"
          ? {
              need: pending.need,
              card: card(g, pending.card),
              source: pending.source,
              remaining: pending.remaining,
              armorAllowed:
                pending.need === "jink" &&
                !pending.ignoreArmor &&
                !pending.armorAttempted &&
                equipped(g, player(g, pending.actor), "armor") === "eight_diagram",
            }
          : {}),
        ...(pending.kind === "rescue" ? { victim: pending.victim } : {}),
        ...(pending.kind === "choose" ? { target: pending.target, mode: pending.mode } : {}),
        ...(pending.kind === "nullify"
          ? {
              target: pending.effect.target,
              card: card(g, pending.effect.card),
              canceled: pending.canceled,
            }
          : {}),
        ...(pending.kind === "collateral" ? { target: pending.target } : {}),
        ...(pending.kind === "weapon"
          ? {
              weapon: pending.weapon,
              target: pending.target,
              card: card(g, pending.card),
            }
          : {}),
        ...(pending.kind === "doubleSword" ? { source: pending.source } : {}),
        ...(pending.kind === "iceDiscard"
          ? { target: pending.target, remaining: pending.remaining }
          : {}),
      }
    : null;
  return structuredClone({
    kind: g.kind,
    ruleset: g.ruleset,
    includeEx: g.includeEx,
    mode: modeOf(g),
    modeState: g.modeState
      ? {
          teams: { ...g.modeState.teams },
          ...(g.modeState.leaders ? { leaders: { ...g.modeState.leaders } } : {}),
          ...(g.modeState.reserves
            ? {
                reserves: { [viewer]: [...(g.modeState.reserves[viewer] ?? [])] },
                remaining: Object.fromEntries(
                  g.players.map((p) => [p.id, g.modeState!.reserves![p.id]?.length ?? 0]),
                ),
              }
            : {}),
          ...(g.modeState.defeated ? { defeated: structuredClone(g.modeState.defeated) } : {}),
          ...(g.modeState.acted ? { acted: [...g.modeState.acted] } : {}),
          ...(g.modeState.activeTeam ? { activeTeam: g.modeState.activeTeam } : {}),
        }
      : null,
    revision: g.revision,
    status: g.status,
    turn: g.turn,
    phase: g.phase,
    winner: g.winner,
    slashUsed: g.slashUsed,
    slashPlayed: g.slashPlayed,
    luoyi: g.luoyi,
    rendeGiven: g.rendeGiven ?? 0,
    skillUses: g.skillUses,
    deckCount: g.deck.length,
    discard: g.discard.map((id) => card(g, id)),
    processing: g.processing
      .filter((id) => pending?.kind !== "guanxingArrange" || !pending.cards.includes(id))
      .map((id) => card(g, id)),
    market: g.market.map((id) => card(g, id)),
    pending: prompt,
    ...(modeOf(g) === "two-v-two" && g.modeState
      ? {
          teamHand: Object.fromEntries(
            g.players
              .filter(
                (p) => p.id !== viewer && g.modeState!.teams[p.id] === g.modeState!.teams[viewer],
              )
              .map((p) => [p.id, p.hand.map((id) => card(g, id))]),
          ),
        }
      : {}),
    players: g.players.map((p) => ({
      id: p.id,
      name: p.name,
      sex: p.sex,
      general: p.general,
      hp: p.hp,
      maxHp: p.maxHp,
      alive: p.alive,
      role:
        modeOf(g) !== "identity" ||
        p.id === viewer ||
        p.role === "lord" ||
        !p.alive ||
        g.status === "finished"
          ? p.role
          : null,
      handCount: p.hand.length,
      hand: p.id === viewer ? p.hand.map((id) => card(g, id)) : null,
      equipment: Object.fromEntries(
        Object.entries(p.equipment).map(([slot, id]) => [slot, card(g, id)]),
      ),
      judging: p.judging.map((id) => card(g, id)),
    })),
    events: [...g.events],
    presentation: projectPresentation(g.presentation),
  });
}
export function assertConservation(g: Game) {
  const ids = [
    ...g.deck,
    ...g.discard,
    ...g.processing.flatMap((id) => g.virtual[id]?.subcards ?? [id]),
    ...g.market,
    ...g.players.flatMap((p) => [...p.hand, ...Object.values(p.equipment), ...p.judging]),
  ];
  requireRule(
    ids.length === Object.keys(g.cards).length &&
      new Set(ids).size === ids.length &&
      ids.every((id) => Boolean(g.cards[id])),
    "牌区守恒检查失败",
  );
  requireRule(
    Object.keys(g.virtual).every((id) => g.processing.includes(id)),
    "虚拟牌未在结算区",
  );
}
