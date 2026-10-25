import type { DevKind } from "./game";
export const DEVELOPMENT_CARDS: Record<
  DevKind,
  {
    name: string;
    english: string;
    count: number;
    index: number;
    color: string;
    effect: string;
    timing: string;
    steps: string[];
    example: string;
    note: string;
  }
> = {
  knight: {
    name: "骑士",
    english: "KNIGHT",
    count: 14,
    index: 0,
    color: "#92b6c2",
    effect: "移动强盗，从相邻一位对手手中随机拿走 1 张资源。",
    timing: "自己的回合，掷骰前或交易建造时。",
    steps: [
      "把强盗移动到另一块地形，沙漠也可以。",
      "从新地形周围的对手中选择一人，随机偷取 1 张资源。",
      "这张骑士计入已打出的骑士数量，可能获得最大骑士军队。",
    ],
    example: "你的麦田被强盗封锁。掷骰前打出骑士，把强盗移走；接下来掷中麦田数字时，就能正常生产。",
    note: "骑士不会触发弃一半资源。手里未打出的骑士不计入军队。",
  },
  roads: {
    name: "修路",
    english: "ROAD BUILDING",
    count: 2,
    index: 1,
    color: "#cc9b6d",
    effect: "免费放置最多 2 条道路，仍须满足连通规则。",
    timing: "自己的回合，掷骰前或交易建造时。",
    steps: [
      "使用卡牌后，点击高亮边放下第一条道路。",
      "继续选择合法位置放置第二条；它可以连接刚放下的道路。",
      "如果棋子只剩一条，或已没有合法位置，就只放能够放下的数量。",
    ],
    example: "你距离一个空交点还有两条边。打出修路，连续向那里延伸两条路，不需要支付木材或砖块。",
    note: "不能穿过对手的村庄，也不能违反道路连通规则。修路本身没有直接胜利分。",
  },
  plenty: {
    name: "丰收",
    english: "YEAR OF PLENTY",
    count: 2,
    index: 2,
    color: "#c3c983",
    effect: "从银行领取 2 张现有资源，可以相同，也可以不同。",
    timing: "自己的回合，掷骰前或交易建造时。",
    steps: [
      "选择第一张资源，再选择第二张资源。",
      "确认后，资源从银行进入你的手牌。",
      "资源立即可用于接下来的交易或建造。",
    ],
    example: "你已有 2 麦子、1 矿石，离升级城市还缺 2 矿石。丰收时选择两次矿石，刚好补齐。",
    note: "不能选择银行没有的资源。若全银行合计不足两张，只领取实际剩余的数量。",
  },
  monopoly: {
    name: "垄断",
    english: "MONOPOLY",
    count: 2,
    index: 3,
    color: "#daa979",
    effect: "指定一种资源，获得所有对手手中该种资源。",
    timing: "自己的回合，掷骰前或交易建造时。",
    steps: [
      "选择木材、砖块、羊毛、麦子或矿石中的一种。",
      "所有对手交出手中这种资源的全部数量。",
      "这些资源进入你的手牌；银行中的资源不受影响。",
    ],
    example: "选择麦子。两位对手分别有 2 张和 3 张麦子，你得到 5 张；没有麦子的对手无需交牌。",
    note: "只影响资源卡，不影响发展卡。不揭示对手其余资源的组成。",
  },
  vp: {
    name: "胜利点",
    english: "VICTORY POINT",
    count: 5,
    index: 4,
    color: "#e6c37b",
    effect: "每张提供 1 个隐藏胜利点，达到获胜条件时自动公开。",
    timing: "无需主动打出；在自己的回合检查胜利。",
    steps: [
      "买到后保留在手中，对手只能看到你的发展卡总数。",
      "自己的分数显示已包含它；对手看到的分数暂不包含。",
      "当自己的回合达到至少 10 分，系统宣布获胜并公开卡牌。",
    ],
    example: "你有 9 分，在自己的回合买到一张胜利点卡，立即达到 10 分获胜，不必等下一回合。",
    note: "不受每回合一张行动卡的限制，也不受新购卡当回合禁用的限制。5 张胜利点卡效果相同。",
  },
};
export const DEVELOPMENT_ORDER: DevKind[] = ["knight", "roads", "plenty", "monopoly", "vp"];
