export const PLAYER_COLORS = ["#efbd72", "#77d9c0", "#e999a9", "#9eaaf5", "#d3df7b", "#f29d72"];
export const TOKENS = ["帆船", "猫咪", "火箭", "跑车", "热气球", "飞鸟"];
export const GROUPS = [
  { name: "地中海小镇", color: "#bd8267", cost: 50 },
  { name: "北欧港湾", color: "#92cddb", cost: 50 },
  { name: "樱花街区", color: "#e393ba", cost: 100 },
  { name: "沙漠集市", color: "#eea553", cost: 100 },
  { name: "巴黎大道", color: "#df716e", cost: 150 },
  { name: "纽约都会", color: "#dfc765", cost: 150 },
  { name: "热带海岸", color: "#7fc49c", cost: 200 },
  { name: "未来之城", color: "#849ce0", cost: 200 },
];
export type Space = {
  id: number;
  name: string;
  en: string;
  kind:
    | "street"
    | "rail"
    | "utility"
    | "start"
    | "jail"
    | "parking"
    | "go-jail"
    | "chance"
    | "chest"
    | "tax";
  price?: number;
  group?: number;
  rent?: number[];
  amount?: number;
};
const street = (
  id: number,
  name: string,
  en: string,
  group: number,
  price: number,
  rent: number[],
): Space => ({ id, name, en, kind: "street", group, price, rent });
const special = (
  id: number,
  name: string,
  en: string,
  kind: Space["kind"],
  amount?: number,
): Space => ({ id, name, en, kind, amount });
export const SPACES: Space[] = [
  special(0, "启程广场", "BON VOYAGE", "start"),
  street(1, "波西塔诺", "POSITANO", 0, 60, [2, 10, 30, 90, 160, 250]),
  special(2, "城市来信", "CITY POST", "chest"),
  street(3, "圣托里尼", "SANTORINI", 0, 60, [4, 20, 60, 180, 320, 450]),
  special(4, "所得税", "INCOME TAX", "tax", 200),
  { id: 5, name: "海岸列车", en: "COAST EXPRESS", kind: "rail", price: 200 },
  street(6, "哥本哈根", "COPENHAGEN", 1, 100, [6, 30, 90, 270, 400, 550]),
  special(7, "旅行奇遇", "BON CHANCE", "chance"),
  street(8, "斯德哥尔摩", "STOCKHOLM", 1, 100, [6, 30, 90, 270, 400, 550]),
  street(9, "赫尔辛基", "HELSINKI", 1, 120, [8, 40, 100, 300, 450, 600]),
  special(10, "拘留所", "JUST VISITING", "jail"),
  street(11, "京都花见", "KYOTO", 2, 140, [10, 50, 150, 450, 625, 750]),
  { id: 12, name: "光能电站", en: "SOLAR WORKS", kind: "utility", price: 150 },
  street(13, "大阪夜市", "OSAKA", 2, 140, [10, 50, 150, 450, 625, 750]),
  street(14, "东京银座", "TOKYO", 2, 160, [12, 60, 180, 500, 700, 900]),
  { id: 15, name: "东方快线", en: "ORIENT EXPRESS", kind: "rail", price: 200 },
  street(16, "马拉喀什", "MARRAKESH", 3, 180, [14, 70, 200, 550, 750, 950]),
  special(17, "城市来信", "CITY POST", "chest"),
  street(18, "佩特拉", "PETRA", 3, 180, [14, 70, 200, 550, 750, 950]),
  street(19, "迪拜金街", "DUBAI", 3, 200, [16, 80, 220, 600, 800, 1000]),
  special(20, "中央公园", "TAKE A BREATH", "parking"),
  street(21, "蒙马特", "MONTMARTRE", 4, 220, [18, 90, 250, 700, 875, 1050]),
  special(22, "旅行奇遇", "BON CHANCE", "chance"),
  street(23, "塞纳河畔", "SEINE", 4, 220, [18, 90, 250, 700, 875, 1050]),
  street(24, "香榭大道", "CHAMPS ELYSEES", 4, 240, [20, 100, 300, 750, 925, 1100]),
  { id: 25, name: "大陆铁路", en: "CONTINENTAL", kind: "rail", price: 200 },
  street(26, "布鲁克林", "BROOKLYN", 5, 260, [22, 110, 330, 800, 975, 1150]),
  street(27, "百老汇", "BROADWAY", 5, 260, [22, 110, 330, 800, 975, 1150]),
  { id: 28, name: "海湾水务", en: "WATER WORKS", kind: "utility", price: 150 },
  street(29, "第五大道", "FIFTH AVENUE", 5, 280, [24, 120, 360, 850, 1025, 1200]),
  special(30, "临时拘留", "GO TO JAIL", "go-jail"),
  street(31, "巴厘岛", "BALI", 6, 300, [26, 130, 390, 900, 1100, 1275]),
  street(32, "檀香山", "HONOLULU", 6, 300, [26, 130, 390, 900, 1100, 1275]),
  special(33, "城市来信", "CITY POST", "chest"),
  street(34, "黄金海岸", "GOLD COAST", 6, 320, [28, 150, 450, 1000, 1200, 1400]),
  { id: 35, name: "极光专列", en: "AURORA EXPRESS", kind: "rail", price: 200 },
  special(36, "旅行奇遇", "BON CHANCE", "chance"),
  street(37, "云端花园", "SKY GARDENS", 7, 350, [35, 175, 500, 1100, 1300, 1500]),
  special(38, "奢侈税", "LUXURY TAX", "tax", 100),
  street(39, "星港中心", "STAR HARBOR", 7, 400, [50, 200, 600, 1400, 1700, 2000]),
];
export type Card = {
  id: string;
  deck: "chance" | "chest";
  title: string;
  body: string;
  effect: "move" | "money" | "jail" | "free" | "back" | "rail" | "utility" | "repairs" | "each";
  value: number;
  hotel?: number;
};
const c = (
  deck: Card["deck"],
  i: number,
  title: string,
  body: string,
  effect: Card["effect"],
  value = 0,
  hotel?: number,
): Card => ({ id: `${deck}-${i}`, deck, title, body, effect, value, hotel });
export const CARDS: Card[] = [
  c("chance", 0, "下一站，星港", "前往星港中心。", "move", 39),
  c("chance", 1, "重新出发", "前往启程广场，领取 200。", "move", 0),
  c("chance", 2, "大道邀约", "前往香榭大道，经过起点领取 200。", "move", 24),
  c("chance", 3, "花见之约", "前往京都花见，经过起点领取 200。", "move", 11),
  c("chance", 4, "搭上特别列车", "前往下一个铁路站。若归别人所有，支付两倍铁路租金。", "rail"),
  c("chance", 5, "列车惊喜", "前往下一个铁路站。若归别人所有，支付两倍铁路租金。", "rail"),
  c(
    "chance",
    6,
    "城市能源考察",
    "前往下一个公共事业。若归别人所有，重新掷骰，支付点数的 10 倍。",
    "utility",
  ),
  c("chance", 7, "投资分红", "银行向你支付 50。", "money", 50),
  c("chance", 8, "旅行通行证", "保留此卡，可以免费出狱或与其他玩家交易。", "free"),
  c("chance", 9, "走错了路", "后退三格，并处理落点事件。", "back", 3),
  c("chance", 10, "手续有误", "直接前往拘留所，不领取经过起点的奖励。", "jail"),
  c("chance", 11, "修缮街区", "每栋房屋支付 25，每座酒店支付 100。", "repairs", 25, 100),
  c("chance", 12, "超速罚单", "向银行支付 15。", "money", -15),
  c("chance", 13, "海岸旅行", "前往海岸列车，经过起点领取 200。", "move", 5),
  c("chance", 14, "朋友聚餐", "向每位其他玩家支付 50。", "each", -50),
  c("chance", 15, "投资到期", "银行向你支付 150。", "money", 150),
  c("chest", 0, "回到出发地", "前往启程广场，领取 200。", "move", 0),
  c("chest", 1, "银行更正", "银行向你支付 200。", "money", 200),
  c("chest", 2, "健康检查", "向银行支付 50。", "money", -50),
  c("chest", 3, "售出纪念品", "银行向你支付 50。", "money", 50),
  c("chest", 4, "自由通行", "保留此卡，可以免费出狱或与其他玩家交易。", "free"),
  c("chest", 5, "需要协助调查", "直接前往拘留所，不领取经过起点的奖励。", "jail"),
  c("chest", 6, "假期基金到期", "银行向你支付 100。", "money", 100),
  c("chest", 7, "退税到账", "银行向你支付 20。", "money", 20),
  c("chest", 8, "生日快乐", "每位其他玩家向你支付 10。", "each", 10),
  c("chest", 9, "保险到期", "银行向你支付 100。", "money", 100),
  c("chest", 10, "医院账单", "向银行支付 100。", "money", -100),
  c("chest", 11, "进修学费", "向银行支付 50。", "money", -50),
  c("chest", 12, "顾问酬劳", "银行向你支付 25。", "money", 25),
  c("chest", 13, "街道维修", "每栋房屋支付 40，每座酒店支付 115。", "repairs", 40, 115),
  c("chest", 14, "摄影比赛奖", "银行向你支付 10。", "money", 10),
  c("chest", 15, "远方的礼物", "银行向你支付 100。", "money", 100),
];
export const cardById = (id: string) => CARDS.find((c) => c.id === id)!;
export const groupSpaces = (id: number) =>
  SPACES.filter((s) => s.group === SPACES[id].group && s.kind === "street");
export const money = (n: number) => new Intl.NumberFormat("zh-CN").format(n);
export function coordinate(id: number) {
  if (id <= 10) return { x: 10 - id, y: 10 };
  if (id <= 20) return { x: 0, y: 20 - id };
  if (id <= 30) return { x: id - 20, y: 0 };
  return { x: 10, y: id - 30 };
}
