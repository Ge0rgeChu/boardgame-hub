/** Classic standard roster. Skill names identify this edition; no revised generals. */
export type Faction = "蜀" | "魏" | "吴" | "群";
export interface General {
  id: string;
  name: string;
  faction: Faction;
  hp: number;
  skills: string[];
  art: string;
}
const roster: [string, string, Faction, number, string][] = [
  ["liubei", "刘备", "蜀", 4, "仁德 激将"],
  ["guanyu", "关羽", "蜀", 4, "武圣"],
  ["zhangfei", "张飞", "蜀", 4, "咆哮"],
  ["zhugeliang", "诸葛亮", "蜀", 3, "观星 空城"],
  ["zhaoyun", "赵云", "蜀", 4, "龙胆"],
  ["machao", "马超", "蜀", 4, "马术 铁骑"],
  ["huangyueying", "黄月英", "蜀", 3, "集智 奇才"],
  ["sunquan", "孙权", "吴", 4, "制衡 救援"],
  ["ganning", "甘宁", "吴", 4, "奇袭"],
  ["lvmeng", "吕蒙", "吴", 4, "克己"],
  ["huanggai", "黄盖", "吴", 4, "苦肉"],
  ["zhouyu", "周瑜", "吴", 3, "英姿 反间"],
  ["daqiao", "大乔", "吴", 3, "国色 流离"],
  ["luxun", "陆逊", "吴", 3, "谦逊 连营"],
  ["sunshangxiang", "孙尚香", "吴", 3, "结姻 枭姬"],
  ["caocao", "曹操", "魏", 4, "奸雄 护驾"],
  ["simayi", "司马懿", "魏", 3, "反馈 鬼才"],
  ["xiahoudun", "夏侯惇", "魏", 4, "刚烈"],
  ["zhangliao", "张辽", "魏", 4, "突袭"],
  ["xuchu", "许褚", "魏", 4, "裸衣"],
  ["guojia", "郭嘉", "魏", 3, "天妒 遗计"],
  ["zhenji", "甄姬", "魏", 3, "倾国 洛神"],
  ["huatuo", "华佗", "群", 3, "急救 青囊"],
  ["lvbu", "吕布", "群", 4, "无双"],
  ["diaochan", "貂蝉", "群", 3, "离间 闭月"],
];
export const GENERALS: General[] = roster.map(
  ([id, name, faction, hp, skills], i) => ({
    id,
    name,
    faction,
    hp,
    skills: skills.split(" "),
    art: `/sanguosha/generals/${100101 + i * 100}.png`,
  }),
);
export type CardKind = "基本牌" | "锦囊牌" | "装备牌";
export interface CardDefinition {
  id: string;
  name: string;
  kind: CardKind;
  column: number;
  row: number;
  summary: string;
  ex: boolean;
}
const cards: [string, string, CardKind, number, number, string, boolean?][] = [
  [
    "slash",
    "杀",
    "基本牌",
    2,
    4,
    "出牌阶段，对攻击范围内的一名其他角色使用；对方须出闪，否则受到 1 点伤害。通常每个出牌阶段限用一张。",
  ],
  [
    "jink",
    "闪",
    "基本牌",
    2,
    5,
    "响应杀使用，抵消这张杀对你的效果。不能在出牌阶段随意打出。",
  ],
  [
    "peach",
    "桃",
    "基本牌",
    7,
    6,
    "出牌阶段为受伤的自己回复 1 点体力；濒死结算时也可用于救援。",
  ],
  [
    "duel",
    "决斗",
    "锦囊牌",
    8,
    0,
    "与一名其他角色轮流打出杀，由对方先出；先无法打出者受到另一方造成的 1 点伤害。",
  ],
  [
    "dismantlement",
    "过河拆桥",
    "锦囊牌",
    3,
    6,
    "弃置另一名角色手牌、装备区或判定区里的一张牌，不受距离限制。",
  ],
  [
    "snatch",
    "顺手牵羊",
    "锦囊牌",
    7,
    3,
    "获得距离 1 以内的一名其他角色手牌、装备区或判定区里的一张牌。",
  ],
  ["ex_nihilo", "无中生有", "锦囊牌", 12, 4, "你摸两张牌。"],
  [
    "savage_assault",
    "南蛮入侵",
    "锦囊牌",
    0,
    4,
    "其他角色依次响应一张杀，否则受到 1 点伤害。",
  ],
  [
    "archery_attack",
    "万箭齐发",
    "锦囊牌",
    8,
    4,
    "其他角色依次响应一张闪，否则受到 1 点伤害。",
  ],
  [
    "god_salvation",
    "桃园结义",
    "锦囊牌",
    7,
    9,
    "所有受伤角色按顺序各回复 1 点体力。",
  ],
  [
    "amazing_grace",
    "五谷丰登",
    "锦囊牌",
    8,
    8,
    "亮出与存活人数相同数量的牌，每名角色按顺序选取一张。",
  ],
  [
    "collateral",
    "借刀杀人",
    "锦囊牌",
    4,
    8,
    "指定有武器的其他角色及其攻击范围内的另一角色；前者须对后者使用杀，否则交出武器给你。",
  ],
  [
    "nullification",
    "无懈可击",
    "锦囊牌",
    10,
    4,
    "在锦囊对一个目标生效前抵消其效果，也可以响应另一张无懈可击。",
  ],
  [
    "indulgence",
    "乐不思蜀",
    "锦囊牌",
    10,
    0,
    "置入其他角色判定区；判定不是红桃时，该角色跳过出牌阶段。",
  ],
  [
    "lightning",
    "闪电",
    "锦囊牌",
    2,
    6,
    "置入自己判定区；判定黑桃 2–9 时受到 3 点雷电伤害，否则传给下一位合法角色。",
  ],
  [
    "crossbow",
    "诸葛连弩",
    "装备牌",
    6,
    9,
    "武器 · 范围 1。你的出牌阶段使用杀没有次数限制。",
  ],
  [
    "double_sword",
    "雌雄双股剑",
    "装备牌",
    11,
    5,
    "武器 · 范围 2。对异性角色使用杀时，可令其选择弃一张手牌或让你摸一张牌。",
  ],
  [
    "qinggang_sword",
    "青釭剑",
    "装备牌",
    1,
    4,
    "武器 · 范围 2。使用杀时忽略目标的防具。",
  ],
  [
    "blade",
    "青龙偃月刀",
    "装备牌",
    0,
    0,
    "武器 · 范围 3。杀被闪抵消后，可以继续对同一目标使用杀。",
  ],
  [
    "spear",
    "丈八蛇矛",
    "装备牌",
    14,
    1,
    "武器 · 范围 3。可以将两张手牌当作一张杀使用或打出。",
  ],
  [
    "axe",
    "贯石斧",
    "装备牌",
    3,
    4,
    "武器 · 范围 3。杀被闪抵消时，可另弃两张牌使这张杀继续造成伤害。",
  ],
  [
    "halberd",
    "方天画戟",
    "装备牌",
    3,
    1,
    "武器 · 范围 4。使用的杀是最后一张手牌时，可额外指定至多两名合法目标。",
  ],
  [
    "kylin_bow",
    "麒麟弓",
    "装备牌",
    1,
    3,
    "武器 · 范围 5。用杀造成伤害时，可以弃置目标装备区里的一张坐骑。",
  ],
  [
    "eight_diagram",
    "八卦阵",
    "装备牌",
    14,
    6,
    "防具。需要闪时可判定；红色则视为打出一张闪，否则仍可从手牌出闪。",
  ],
  [
    "chitu",
    "赤兔",
    "装备牌",
    14,
    5,
    "进攻坐骑 · 计算你到其他角色的距离时减 1。",
  ],
  [
    "dayuan",
    "大宛",
    "装备牌",
    9,
    8,
    "进攻坐骑 · 计算你到其他角色的距离时减 1。",
  ],
  [
    "zixing",
    "紫骍",
    "装备牌",
    9,
    2,
    "进攻坐骑 · 计算你到其他角色的距离时减 1。",
  ],
  ["dilu", "的卢", "装备牌", 9, 7, "防御坐骑 · 计算其他角色到你的距离时加 1。"],
  [
    "jueying",
    "绝影",
    "装备牌",
    9,
    0,
    "防御坐骑 · 计算其他角色到你的距离时加 1。",
  ],
  [
    "zhuahuangfeidian",
    "爪黄飞电",
    "装备牌",
    6,
    7,
    "防御坐骑 · 计算其他角色到你的距离时加 1。",
  ],
  [
    "ice_sword",
    "寒冰剑",
    "装备牌",
    4,
    0,
    "EX 武器 · 范围 2。杀造成伤害时，可改为依次弃置目标的两张牌。",
    true,
  ],
  [
    "renwang_shield",
    "仁王盾",
    "装备牌",
    1,
    8,
    "EX 防具。黑色杀对你无效。",
    true,
  ],
];
export const CARDS: CardDefinition[] = cards.map(
  ([id, name, kind, column, row, summary, ex = false]) => ({
    id,
    name,
    kind,
    column,
    row,
    summary,
    ex,
  }),
);
export const cardById = (id: string) => CARDS.find((card) => card.id === id)!;
export const EDITION = "经典标准版 · 25 将 · 标准牌＋EX";
export const ROLES = [
  { id: "lord", name: "主公", x: 621, goal: "与忠臣消灭所有反贼和内奸。" },
  { id: "loyalist", name: "忠臣", x: 486, goal: "保护主公，帮助主公获胜。" },
  { id: "rebel", name: "反贼", x: 211, goal: "击败主公。" },
  {
    id: "renegade",
    name: "内奸",
    x: 350,
    goal: "先消灭其余角色，最后与主公单挑并获胜。",
  },
];
