"use client";
import BalancedManual from "./balanced-manual";
import JailManual from "./jail-manual";
import { useState } from "react";
import { CARDS, SPACES, GROUPS } from "@/lib/world/data";
const CHAPTERS = [
  [
    "开局与目标",
    "2–6 位玩家各持 1500，从启程广场开始。系统随机决定第一位玩家，然后依座次轮流行动。其他玩家全部破产、只剩你时获胜。现金是游戏币，不涉及现实货币。",
    "同一浏览器的座位会保存；刷新和短暂断网后可重连。清除 Cookie、换设备或换浏览器不能接管原座位。正式房间没有自动托管或回合倒计时，离开的朋友需要回来完成操作。",
  ],
  [
    "一个回合怎么走",
    "先处理需要立即结算的事件，再管理资产或交易。点击掷骰，按总点数前进；落点可能买地、付租、纳税或抽卡。处理完后结束回合。",
    "掷出双骰，处理落点后还能再掷；连续第三次双骰直接入狱。经过或到达启程广场领取 200；直接入狱不领取。普通落在拘留所只是探访。",
  ],
  [
    "购买与拍卖",
    "落在无主地产，可按地契价格购买；如果拒绝或现金不足，须交给银行拍卖。包括拒绝购买的人在内，所有未破产玩家都能竞价。",
    "线上采用出价/退出流程：任何正整数均可作为首价，之后必须加价且不超过现金。最高价玩家无需操作，直到其他人都退出。无人出价则地产留在银行。没有限时，退出本次后不能重新加入。",
  ],
  [
    "租金、铁路与公共事业",
    "系统会自动向落点玩家收租。抵押地不收租；拥有整组同色街区时，未开发地产的基础租金翻倍。同组有抵押地时，其他未抵押空地仍享受翻倍。",
    "铁路按持有数量收取 25 / 50 / 100 / 200。公共事业：一家收本次骰点 ×4，两家 ×10。特殊奇遇会把铁路租金翻倍，或重新掷骰计算公共事业租金。每张地契可点击查看完整价格表。",
  ],
  [
    "建房与酒店",
    "拥有整组、全部解除抵押后，可按每组建造成本购买房屋。必须均匀建设：从当前建筑最少的地块开始加一层。四栋房屋可升级一座酒店，四栋房屋归还银行。",
    "银行只提供 32 栋房屋和 12 座酒店，用完要等别人售回。建筑在本版按服务器接收顺序购买，暂未加入多人争抢最后建筑的拍卖。该处与实体规则不同。",
  ],
  [
    "卖房、抵押与赎回",
    "卖建筑按原成本的一半收回，且从同组最高的地块逐层出售。酒店降级需银行能提供四栋房屋；不够时可整组售回建筑。抵押地产前，整组所有建筑须售回。",
    "抵押获得地价的一半；赎回支付抵押本金加 10% 利息。不能贷款给别的玩家，不能给银行卖地，只能抵押、交易或破产清算。",
  ],
  [
    "玩家交易",
    "可以组合交换现金、未开发地产、免费出狱卡。发起人提出方案，对方接受后才同时成交，也能拒绝或撤回。报价接受时会重新检查现金、所有权和建筑状态。",
    "本版交易抵押地产默认保留抵押：接收者立即支付抵押本金的 10% 利息，以后赎回再付本金与 10% 利息。破产接收抵押地产时，可当场选择赎回或保留。实体游戏交易也可约定当场赎回，本版可通过先赎回后交易达成。",
  ],
  [
    "拘留所与免费出狱卡",
    "被“临时拘留”格、入狱卡或第三次双骰送入拘留所，本次行动结束。掷骰前可交 50 保释或使用出狱卡；也可尝试双骰，最多三次。",
    "在拘留所掷出双骰，按点数移动，但没有额外投掷。第三次失败必须交 50，再按本次点数移动。现金不够先筹款。在拘留所仍可收租、交易和管理地产。",
  ],
  [
    "欠款、破产与胜负",
    "现金不足会停在筹款阶段。你可以卖建筑、抵押或交易，再支付欠款。仍有足够变现资产时，不能直接宣告破产。",
    "无力偿还玩家：建筑半价售回，现金、地产与出狱卡归债权人；抵押利息由接收人处理。无力偿还银行：卡片回牌堆、地产解除抵押，逐块向剩余玩家拍卖。只剩一人时获胜。",
  ],
  [
    "卡片与特别地块",
    "旅行奇遇和城市来信各 16 张，开局洗牌。每次从顶端抽一张，执行后放到底部；出狱卡留在手里，使用后才放回。卡片移动也要处理新落点。",
    "所得税固定 200，奢侈税固定 100。中央公园没有奖金，所有税款进入银行。银行现金无限；界面会显示玩家现金和地产估值，帮助你评估交易。",
  ],
];
export default function WorldManual({
  classic = false,
  legacy = false,
}: {
  classic?: boolean;
  legacy?: boolean;
}) {
  return classic ? <ClassicManual /> : legacy ? <JailManual /> : <BalancedManual />;
}
function ClassicManual() {
  const [tab, setTab] = useState("规则"),
    [q, setQ] = useState("");
  return (
    <div className="world-manual">
      <nav>
        {["规则", "全部事件卡", "地产图鉴"].map((t) => (
          <button className={tab === t ? "active" : ""} key={t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      <input
        aria-label="搜索大富翁手册"
        placeholder="搜索：拍卖、酒店、出狱、抵押…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {tab === "规则" ? (
        CHAPTERS.filter((c) => c.join("").includes(q)).map(([title, ...paras], i) => (
          <section key={title}>
            <span>章节 {String(i + 1).padStart(2, "0")}</span>
            <h3>{title}</h3>
            {paras.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))
      ) : tab === "全部事件卡" ? (
        <div className="world-card-catalog">
          {CARDS.filter((c) => (c.title + c.body).includes(q)).map((c) => (
            <article key={c.id} className={c.deck}>
              <small>{c.deck === "chance" ? "旅行奇遇" : "城市来信"}</small>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="world-property-catalog">
          {SPACES.filter(
            (s) => s.price && (s.name + s.en).toLowerCase().includes(q.toLowerCase()),
          ).map((s) => (
            <article
              key={s.id}
              style={{ borderLeftColor: s.group === undefined ? "#91b6ad" : GROUPS[s.group].color }}
            >
              <h3>
                {s.name}
                <small>{s.en}</small>
              </h3>
              <p>
                购买 {s.price} · 抵押 {s.price! / 2}
                {s.group !== undefined ? ` · 建筑 ${GROUPS[s.group].cost}` : ""}
              </p>
              <small>
                {s.rent
                  ? `租金：${s.rent.join(" / ")}`
                  : s.kind === "rail"
                    ? "租金：25 / 50 / 100 / 200"
                    : "租金：骰点 ×4 或 ×10"}
              </small>
            </article>
          ))}
        </div>
      )}
      {!(tab === "规则"
        ? CHAPTERS.some((c) => c.join("").includes(q))
        : tab === "全部事件卡"
          ? CARDS.some((c) => (c.title + c.body).includes(q))
          : SPACES.some(
              (s) => s.price && (s.name + s.en).toLowerCase().includes(q.toLowerCase()),
            )) && (
        <div className="manual-search-empty" role="status">
          没有找到相关内容。可以试试「租金」「出狱」或卡牌名称。
          <button className="text-button" onClick={() => setQ("")}>
            清除搜索
          </button>
        </div>
      )}
      <footer>
        参考{" "}
        <a
          href="https://instructions.hasbro.com/en-us/instruction/monopoly-board-game-classic-game-with-storage-tray-and-larger-tokens-family-games-8"
          target="_blank"
          rel="noreferrer"
        >
          Hasbro 经典版规则
        </a>{" "}
        · 原创地图、地名与卡片文案。本项目是非官方的朋友桌游实现。线上差异已在对应章节标明。
      </footer>
    </div>
  );
}
