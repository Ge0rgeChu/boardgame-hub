import { CARDS, type Card } from "./data";
import type { JailCard } from "./jail-cards";

// New IDs keep already-saved Go to Jail rooms and their card meanings stable.
export const BALANCED_ITEMS: JailCard[] = [
  {
    id: "b-arrest",
    en: "Objection",
    title: "当场举报",
    deck: "normal",
    copies: 3,
    timing: "counter",
    target: "none",
    body: "取消刚打出的一张道具。没有额外罚款或入狱惩罚；也能反制另一张举报。",
  },
  {
    id: "b-zoning",
    en: "Building permit",
    title: "建设许可",
    deck: "normal",
    copies: 3,
    timing: "active",
    target: "own",
    body: "在自己一块未抵押街道远程建一栋房，支付正常建造费减 50。最多四房，不可升级酒店，仍受银行库存限制。",
  },
  {
    id: "b-launder",
    en: "Purchase voucher",
    title: "特价地契",
    deck: "normal",
    copies: 3,
    timing: "active",
    target: "none",
    body: "落在无主地产、尚未购买时使用：按地价减 50 买下本次落点。不适用于拍卖或远程买地。",
  },
  {
    id: "b-lam",
    en: "Short trip",
    title: "自由行程",
    deck: "normal",
    copies: 3,
    timing: "move",
    target: "space",
    body: "替代本回合首次掷骰，选择前进 1–6 格，正常处理落点。经过起点照常领取 200；不能选择原地绕圈。",
  },
  {
    id: "b-pocket",
    en: "Small change",
    title: "摸走纸钞",
    deck: "normal",
    copies: 2,
    timing: "active",
    target: "player",
    body: "向一名玩家收取最多 50。对方现金不足时只收现有现金，不要求抵押或因此破产。",
  },
  {
    id: "b-stick",
    en: "Rent relief",
    title: "租金减免",
    deck: "normal",
    copies: 3,
    timing: "rent",
    target: "none",
    body: "在自己付租前，减免本次租金，最多 100；不足 100 则免付。不倒收房东的钱，同一笔租金只能减免一次。",
  },
  {
    id: "b-train",
    en: "Rail pass",
    title: "搭乘列车",
    deck: "normal",
    copies: 2,
    timing: "move",
    target: "none",
    body: "替代本回合首次掷骰，前往下一座车站。按正常价格购买、拍卖或付租，不免费拿地。经过起点照常领 200。",
  },
  {
    id: "b-bribe",
    en: "Local rebate",
    title: "邻里回馈",
    deck: "normal",
    copies: 2,
    timing: "active",
    target: "none",
    body: "从银行领取 50。可在自己的筹款阶段使用；金额不随地产数或玩家人数增加。",
  },
];
export const balancedItemIds = () =>
  BALANCED_ITEMS.flatMap((c) => Array.from({ length: c.copies }, (_, i) => `${c.id}#${i}`));
export type BalancedEvent = Omit<Card, "effect"> & {
  effect: Card["effect"] | "item" | "forward" | "choice";
  source: "classic" | "custom" | "community";
};
const extra = (
  deck: "chance" | "chest",
  id: string,
  title: string,
  body: string,
  effect: BalancedEvent["effect"],
  value = 0,
  source: BalancedEvent["source"] = "custom",
): BalancedEvent => ({ deck, id: `v2-${deck}-${id}`, title, body, effect, value, source });
export const BALANCED_EVENTS: BalancedEvent[] = [
  ...CARDS.map((c) => ({
    ...c,
    title: c.effect === "free" ? "免费出狱" : c.title,
    body:
      c.effect === "free"
        ? "保留此卡。自己的回合开始时免费出狱；可自愿交易，用后回原牌堆底。"
        : c.body.replaceAll("拘留所", "监狱"),
    source: "classic" as const,
  })),
  ...(["chance", "chest"] as const).flatMap((deck) =>
    Array.from({ length: 4 }, (_, i) =>
      extra(
        deck,
        `item-${i}`,
        "随行锦囊",
        "获得一张普通道具，下个正常回合开始后可用。道具抽空时本次不补发。",
        "item",
      ),
    ),
  ),
  extra("chance", "delay", "改签补偿", "航班改签，银行补偿你 50。", "money", 50),
  extra("chance", "luggage", "行李超重", "向银行支付行李托运费 50。", "money", -50),
  extra("chance", "walk", "步行小路", "前进三格，正常处理落点；经过起点照常领 200。", "forward", 3),
  extra(
    "chance",
    "choice",
    "临时行程",
    "选择领取银行补贴 25，或前进 1–3 格并正常处理落点。经过起点照常领 200。",
    "choice",
  ),
  extra(
    "chest",
    "neighbors",
    "帮邻居搬家",
    "完成搬家帮工，从银行领取酬劳 50。",
    "money",
    50,
    "community",
  ),
  extra("chest", "rescue", "救助小动物", "向银行支付救助物资费用 25。", "money", -25, "community"),
  extra("chest", "fair", "街区义卖", "义卖摊位结余，银行向你支付 25。", "money", 25, "community"),
  extra("chest", "local", "街角小店", "本地购物返现，银行向你支付 25。", "money", 25, "community"),
];
export const balancedEvent = (id: string) => BALANCED_EVENTS.find((c) => c.id === id);
export const retainedCard = (id: string): JailCard | undefined => {
  const c = balancedEvent(id);
  return c?.effect === "free"
    ? {
        id: c.id,
        en: "Get out of jail free",
        title: "免费出狱",
        deck: "normal",
        copies: 1,
        timing: "free",
        target: "none",
        body: c.body,
      }
    : undefined;
};
