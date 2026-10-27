"use client";
import { useState } from "react";
import { uniformIndex } from "@/lib/random";
import {
  Sailboat,
  Compass,
  Gem,
  CloudFog,
  Route,
  Skull,
  Map,
  Anchor,
  Spool,
  Landmark,
  Globe,
  Shuffle,
} from "lucide-react";
import { SEA_SCENARIOS, type SeaScenario } from "@/lib/seafarers-maps";
import { RESOURCES, LABEL, blankHand } from "@/lib/board";
import { goldPlayer, seaTarget } from "@/lib/seafarers";
import { handCount, type GameView, type Action } from "@/lib/game";
import { ResourceIcon } from "./board";

export function ScenarioPicker({
  value,
  onChange,
}: {
  value: SeaScenario;
  onChange: (s: SeaScenario) => void;
}) {
  const [drawn, setDrawn] = useState(false);
  const ids = Object.keys(SEA_SCENARIOS) as SeaScenario[];
  return (
    <>
      <div className="sea-random-row">
        <button
          type="button"
          onClick={() => {
            onChange(ids[uniformIndex(ids.length)]);
            setDrawn(true);
          }}
        >
          <Shuffle size={18} />
          随机选一个场景
        </button>
        <p role="status">
          {drawn ? `随机选中：${SEA_SCENARIOS[value].name}` : "仅从航海家九个场景中等概率选择"}
        </p>
      </div>
      <div className="sea-scenario-picker" role="radiogroup" aria-label="选择航海家场景">
        {(Object.keys(SEA_SCENARIOS) as SeaScenario[]).map((id, i) => {
          const s = SEA_SCENARIOS[id],
            Icon = [Sailboat, Map, CloudFog, Route, Anchor, Spool, Skull, Landmark, Globe][i];
          return (
            <button
              type="button"
              role="radio"
              aria-checked={value === id}
              key={id}
              onClick={() => {
                onChange(id);
                setDrawn(false);
              }}
              className={value === id ? "selected" : ""}
            >
              <Icon size={24} />
              <span>
                <strong>
                  {s.name}
                  <small>
                    {id === "wonders"
                      ? "奇迹竞赛"
                      : id === "pirates"
                        ? "10 分＋要塞"
                        : `${s.target} 分`}
                  </small>
                </strong>
                <em>{s.description}</em>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
export function SeaStatus({ g }: { g: GameView }) {
  if (!g.sea) return null;
  const scene = SEA_SCENARIOS[g.sea.scenario];
  return (
    <section className="sea-status">
      <Sailboat size={23} />
      <div>
        <strong>
          航海家 · {scene.name}
          <span>
            {g.sea.scenario === "wonders"
              ? "奇迹竞赛"
              : g.sea.scenario === "pirates"
                ? "10 分＋夺回要塞"
                : `${seaTarget(g)} 分获胜`}
          </span>
        </strong>
        <p>{scene.description}</p>
      </div>
      <details>
        <summary>本局要点</summary>
        <p>
          船：1 木材＋1 羊毛。道路与船经自己的村庄或城市连接。每次行动最多移动 1 艘符合条件的旧船。
        </p>
        <p>
          {g.sea.scenario === "shores" || g.sea.scenario === "desert"
            ? "初始村庄只能放在主岛。"
            : g.sea.scenario === "islands"
              ? "放置初始村庄的岛是你的家园岛；以后到其他岛定居才有奖励。"
              : g.sea.scenario === "fog"
                ? "初始村庄放在已知陆地；伸入迷雾的路线会发现新地块。"
                : scene.description}
        </p>
        <p>
          你的新区域奖励：{g.sea.bonus[g.self] ?? 0}{" "}
          分。地图按实际开局人数采用官方场景布局；五至六人使用配对回合。
        </p>
      </details>
    </section>
  );
}
export function GoldChoice({
  g,
  send,
  busy,
  guided,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  guided?: boolean;
}) {
  const [cards, setCards] = useState(blankHand),
    p = goldPlayer(g),
    need = Math.min(g.sea?.pendingGold[p] ?? 0, handCount(g.bank)),
    count = handCount(cards);
  return (
    <div className="sea-gold-choice">
      <p>
        {g.sea?.advanced?.pendingRoll !== undefined
          ? "击退海盗的奖励，在生产或七点弃牌前领取。"
          : "金矿产出可以换成任意资源。"}
        你应领取 <b>{need}</b> 张，已选 <b>{count}</b> 张。
      </p>
      <div>
        {RESOURCES.map((r) => (
          <label key={r}>
            <ResourceIcon type={r} />
            <strong>{LABEL[r]}</strong>
            <small>
              银行 {g.bank[r]} · 你有 {g.players[g.self].hand?.[r] ?? 0}
            </small>
            <span>
              <button
                type="button"
                aria-label={`少选一张${LABEL[r]}`}
                disabled={busy || !cards[r]}
                onClick={() => setCards({ ...cards, [r]: cards[r] - 1 })}
              >
                −
              </button>
              <output>{cards[r]}</output>
              <button
                type="button"
                aria-label={`多选一张${LABEL[r]}`}
                disabled={busy || count >= need || cards[r] >= g.bank[r]}
                onClick={() => setCards({ ...cards, [r]: cards[r] + 1 })}
              >
                ＋
              </button>
            </span>
          </label>
        ))}
      </div>
      <button
        className={"primary" + (guided ? " guide-emphasis" : "")}
        disabled={busy || count !== need || RESOURCES.some((r) => cards[r] > g.bank[r])}
        onClick={() => send({ type: "gold-choice", cards })}
      >
        领取 {need} 张资源
      </button>
      <p className="small-note">
        多人同时获得金矿产出时，从当前玩家开始按座位顺序选择；银行不足时领取剩余可用数量。
      </p>
    </div>
  );
}

const chapters = [
  {
    title: "选场景与开局",
    icon: Compass,
    body: [
      "一局只使用一个场景，地图、目标分数和登岛奖励一起确定。创建房间后，所有朋友都能看到同一场景。人数不足时不能开始；三人、四人和五至六人使用相应地图。",
      "通常按正序、再倒序放两组初始建筑；卡坦布匹另加第三组，新世界先轮流放港口。沿海村庄旁可以免费放船，也可以放道路；通常在第二座村庄领取邻接资源；卡坦布匹改为第三座。金矿提供自选资源，海域和沙漠不产资源。",
      "新海岸与穿越沙漠的初始村庄必须在主岛；群岛与迷雾群岛可从已知岛屿中选择。所有村庄仍需满足间距规则，包括狭窄海峡的两岸。",
    ],
  },
  {
    title: "造船与登陆",
    icon: Sailboat,
    body: [
      "每位玩家有 15 条道路和另外 15 艘船。造一艘船花 1 木材＋1 羊毛，放在海域边缘或海岸，连接自己的船或建筑。不能造在两块陆地之间，也不能越过对手建筑继续延伸。",
      "一条边只能容纳一条道路或一艘船。海岸上两者可以任选，但不能重叠。自己的道路和船必须在自己的村庄或城市处换接；仅仅碰到同一个空交点不算连通。",
      "船接到陆地的合法交点后，支付通常费用建村庄；可以从这个村庄继续修路深入岛上。船本身没有分数，登陆的村庄正常计 1 分，场景奖励另计。",
    ],
  },
  {
    title: "移动旧船",
    icon: Sailboat,
    body: [
      "每个行动阶段最多免费移动 1 艘船。先选择“移动旧船”，点选可移动的船，再选合法新位置并确认；新位置可以在自己的另一条航线上。",
      "当次行动刚造的船不能移动。只有开放航线的末端船可移动；连接自己两处建筑的封闭航线不能拆，即使后来被对手建筑截断，也不会因此重新开放。",
      "环形航线是例外：环上只有自己一座建筑时，可移动紧邻该建筑的船；环上没有自己的建筑时，可从环中移出一艘。仍须满足旧船、海盗与次数限制。",
      "海盗所在海域边上的船不能移走，也不能把船移到被封锁的边。已移动的船仍计入自己的 15 艘供应。",
    ],
  },
  {
    title: "海盗与强盗",
    icon: Skull,
    body: [
      "前四个场景和遗忘的部族：掷出 7 后，先按基础规则弃牌，再选择移动强盗或海盗，不能两个都移动。打出骑士也作同样选择。",
      "强盗只上已发现的陆地，封锁生产并可偷取邻接建筑主人的资源。海盗只去已知海域或外海；可从新海域边上有船的一位对手处随机拿 1 张资源。仅有沿海村庄、没有邻接船的玩家不能被海盗偷取。",
      "海盗阻止在该海域边缘造船及移入、移出船只，不阻止建村庄、城市或道路。海盗不扣分，也不截断最长路线。移到外海时没有偷取对象。",
    ],
  },
  {
    title: "金矿与资源库存",
    icon: Gem,
    body: [
      "金矿不是第六种手牌。掷中金矿数字时，邻接村庄获得 1 张自选资源，城市获得 2 张，可以选择相同或不同资源。",
      "普通地块先结算；多人获得金矿产出时依次从银行选择。只可领取银行实际存在的资源，不凭空增加库存。选择期间暂停普通行动计时，使用特殊操作倒计时。",
      "到时未选完，系统从可用库存中随机选足应领数量；银行总量不足则只领现有数量。完成全部必要选择后恢复原步骤。",
    ],
  },
  {
    title: "四个场景与得分",
    icon: Map,
    body: [
      "新海岸 · 14 分：从主岛起步。你首次在每座小岛定居，村庄计 1 分，并额外得到 2 分；不要求你是全桌最早到岛的人。",
      "群岛 · 13 分：三至四人是四岛，五至六人是六岛。初始村庄所在岛是自己的家园岛。每首次在一座非家园岛定居，额外获得 2 分。",
      "迷雾群岛 · 12 分：没有登岛加分。路线到达未知地块边角时发现该地块；产资源的陆地立即给发现者 1 张对应资源，金矿可选 1 张；海域和沙漠没有发现奖励。",
      "穿越沙漠 · 14 分：主岛之外的小岛，以及沙漠另一侧的区域，均可在你首次定居时获得 2 分奖励。可以造船绕行，也可以修路穿越不产资源的沙漠。",
    ],
  },
  {
    title: "迷雾探索的细节",
    icon: CloudFog,
    body: [
      "未知地块与数字分别洗牌，顺序只保存在服务器上。所有人同时看到发现结果；查看网页不能提前读取未来地形。",
      "建路、造船或移动船到达未知交点时会触发探索。不额外掷骰；如果发现陆地，放上该场景牌堆中的数字。探索数字不套用基础地图“红色数字不相邻”的限制。",
      "发现陆地不会凭空放置村庄，也不意味着立刻获得该地块之后的生产。仍需连通路线、满足间距并付费定居。未发现区域不能放强盗或海盗。",
    ],
  },
  {
    title: "最长路线与发展卡",
    icon: Route,
    body: [
      "除卡坦布匹和海盗群岛外，最长道路扩展为最长路线：连续的道路和船都可以计入，首次至少 5 段，奖励 2 分；分支不能全部相加，道路与船的交接必须有自己的建筑。",
      "修路卡：免费放 2 条路、2 艘船，或各一个，依次处理。不能在卡牌两次放置之间插入付费建村庄；没有剩余棋子或合法位置时按实际可放数量完成。",
      "除海盗群岛外，骑士卡移动强盗或海盗，仍累计骑士数量，最大骑士军队规则保留。丰收、垄断和胜利点卡维持基础效果；新购行动卡仍要等自己下一次行动才能使用。",
    ],
  },
  {
    title: "遗忘的部族",
    icon: Anchor,
    body: [
      "目标 13 分。只可在有数字地块旁建村庄；外围无数字岛屿是部族领地，不可殖民。强盗开始可在外围沙漠，移动后只可进入有数字地块。",
      "船新建或移动到奖励所在的边时，立即领取该处唯一一份奖励。红色奖章得 1 分；书本给一张暗置发展卡，视同本次刚买，行动卡下次行动才可用，胜利点立即计入自己的分数。",
      "港口奖励需要搬到自己的沿海村庄或城市旁，并与已有港口至少隔一条边；可用位置会高亮。必须先放港口才能继续原步骤，放好即可使用兑换比例。没有合法位置时先持有，之后自己行动出现位置再放。",
      "三至四人有 8 个得分奖励、4 张发展卡、6 个可迁移港口；五至六人是 10 个得分奖励、6 张卡、8 个港口。发展卡暗置顺序只保存在服务器。",
    ],
  },
  {
    title: "卡坦布匹",
    icon: Spool,
    body: [
      "目标 14 分。开局在南北两座大岛放三组村庄和道路／船：第一轮正序、第二轮倒序、第三轮正序；只按第三座村庄领取起始资源。中央小岛不许建村庄或放强盗，没有最长路线奖励。",
      "小岛角上的数字代表村落。每个村落起始有 5 匹布，另有公共库存 10 匹；三至四人 8 个村落，五至六人 12 个。船从自己的建筑接到村落时建立贸易，立即从该村落领 1 匹布。每个玩家可和同一村落建立一次贸易。",
      "掷中村落数字，所有已建立贸易的玩家各领 1 匹。先消耗村落库存，最后一次不足的部分才由公共库存补齐；一个已经空了的村落以后不再产布。布匹不是资源手牌，不能用来建造或交易，不受七点弃牌影响。",
      "每两匹布算 1 分，单独一匹暂不计分。接到村落的航线视为封闭，不能拆其中的船，但可以继续延伸。建立至少一处村落贸易后才可移动海盗；海盗偷取时可选资源或 1 匹布。",
      "自己的行动达到 14 分立即获胜。若已有至少 5 个村落售罄，则在当次行动结束时按所有玩家总分结算，平分者再比布匹数量。两项仍完全相同，本站显示并列获胜，不额外随机决定。",
    ],
  },
  {
    title: "海盗群岛：舰队与战船",
    icon: Skull,
    body: [
      "目标是同时达到 10 分并夺回自己的要塞。没有强盗、最长路线、最大骑士军队。每人先有地图预置的一座主岛村庄和一艘船，再正常放两组初始建筑；自己的要塞还占用一枚村庄棋子，但夺回前不计分、不生产。",
      "每次主行动掷骰后，海盗舰队先沿箭头前进，格数取两颗骰子中较小的值；这个值也是舰队战力。先处理袭击，再生产或处理七点。五至六人地图带 ! 的格子不会发起袭击。",
      "舰队停在你的建筑旁，比你的战船总数更强时，随机失去 1 张资源，再为每座城市多失去 1 张，最多失去现有手牌。你的战船更多时，先从银行选 1 张奖励资源；相同则无事发生。",
      "骑士卡把连接主岛的普通船中最靠近起点的一艘升级为战船；仍遵守旧卡与每次行动一张的限制。三人局移除全部胜利点卡；四至六人把这些卡作为额外骑士，因此本场景不再有隐藏胜利点卡。",
      "掷出 7 仍按超过七张弃一半；之后当前玩家从任意一位对手随机拿 1 张资源，不再移动任何强盗或海盗。",
    ],
  },
  {
    title: "海盗群岛：登陆与攻城",
    icon: Skull,
    body: [
      "通向西侧的远征只能是一条不分叉的船线，从主岛建筑出发，先接到自己的彩色旗帜登陆点，再到自己的要塞。界面提供同样短的合法路线，不能绕远路封堵别人；主岛沿岸仍可经营其他路线。",
      "航线抵达旗帜后，可按普通费用在这里建村庄。其他西侧位置不可殖民。普通船与战船共同占用 15 艘船的库存；战船被击沉后也回到库存，重新建造时仍是普通船。",
      "当自己的行动结束且航线连到未夺回的要塞时，自动进攻并掷一颗战斗骰。比较这条航线内战船数与骰点：大于骰点移除一层防御；小于损失最靠近要塞的两艘船；相等损失最近的一艘。无论结果如何，攻城后立即结束行动。",
      "要塞有三层防御。移除最后一层后，这枚村庄恢复为正常建筑，计 1 分、收资源、可升级城市。所有玩家的要塞都夺回后，海盗舰队退场。仅达到 10 分但未夺回要塞，不能获胜。",
    ],
  },
  {
    title: "卡坦奇迹",
    icon: Landmark,
    body: [
      "初始建筑只放主岛，不能放在城墙、桥头、灯塔标记和桥头／灯塔相邻禁止位置。后续可正常在标记处建造。没有海盗；首次在每座外岛定居额外得 1 分。",
      "满足某座奇迹的条件后可免费领取；领取即独占，每位玩家最多一座，不能更换。长城需要城墙标记处建筑；大桥需要桥头建筑；大剧院需要两座城市；城堡需要一座城市且至少 6 分；纪念碑需要港口城市与至少五段的连续路线。五至六人另加灯塔和大图书馆。",
      "每座奇迹共四级，每一级支付卡面相同的五张资源。可在一次行动连续建多级，只要付得起。领取条件只在领取时检查；之后即使最长路线变化，也保留建设资格。",
      "长城每级 3 砖＋1 木＋1 麦；大桥及灯塔每级 3 木＋1 羊＋1 麦；大剧院及大图书馆每级 1 砖＋1 木＋3 羊；城堡每级 1 砖＋1 麦＋3 矿；纪念碑每级 3 麦＋2 矿。",
      "胜利有两条路：自己的奇迹完成第四级，立即获胜；或自己的总分至少 10 分，同时奇迹已完成级别严格领先所有对手。只领取但还没建成第一级，不算领先。奇迹等级本身不是胜利点。",
    ],
  },
  {
    title: "新世界",
    icon: Globe,
    body: [
      "目标 12 分，每局随机生成整个海陆布局与数字。三至四人用 42 块地形，五至六人用 63 块。本站采用相同地形及数字数量，分开相邻的 6／8，并不给金矿红色数字。",
      "地图生成后先轮流放港口：当前随机港口类型显示在面板中，点击合法海岸并确认；任意两港之间至少隔一条边。所有港口放完后，第一位玩家开始正常的正序／倒序村庄放置。",
      "初始村庄所在岛都是自己的家园岛。以后首次在每座非家园岛定居额外得 1 分，其他玩家是否到过不影响你的奖励。沙漠仍属于它所在的连续岛屿，不会单独把岛切成两个得分区域。",
      "强盗与海盗都从棋盘外开始，之后按普通航海家规则移动。本站提供规则书的随机新世界玩法，暂不包含规则书最后建议的手工移动地块、自由增减地形等自创地图编辑功能。",
    ],
  },
  {
    title: "五至六人与计时",
    icon: Compass,
    body: [
      "主玩家掷骰、处理生产并行动，然后指定配对玩家获得一次不掷骰的额外行动。额外行动仍可造船、移动 1 艘旧船、海运兑换和使用旧发展卡，但不能与其他玩家交易。",
      "主行动与额外行动分别计算移船和使用行动卡的次数；在自己下一次行动，上一行动买到的发展卡和造好的船不再属于“本次新购”。",
      "达到本场景目标分数时，在自己的主行动或额外行动都可立即获胜。房间倒计时、弃牌、掉线重连和超时结束继续沿用基础版。",
    ],
  },
];
export function SeaManual() {
  const [section, setSection] = useState(0),
    c = chapters[section];
  return (
    <div className="sea-manual">
      <nav aria-label="航海家手册章节">
        {chapters.map((c, i) => (
          <button
            key={c.title}
            aria-current={i === section ? "page" : undefined}
            onClick={() => setSection(i)}
          >
            {String(i + 1).padStart(2, "0")} {c.title}
          </button>
        ))}
      </nav>
      <article>
        <c.icon size={30} />
        <h2>{c.title}</h2>
        {c.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <footer>
          规则依据：
          <a href="https://www.catan.com/seafarers" target="_blank" rel="noreferrer">
            CATAN 航海家 2025 规则及 5–6 人扩展
          </a>
          。原创建模与美术，非官方产品。
        </footer>
      </article>
    </div>
  );
}
