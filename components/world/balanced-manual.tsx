"use client";
import { useState } from "react";
import { BALANCED_EVENTS, BALANCED_ITEMS } from "@/lib/world/balanced-cards";
import { SPACES, GROUPS } from "@/lib/world/data";
import { CardFace } from "./jail-table";
import { EventFace } from "./event-face";

const CHAPTERS = [
  [
    "开局与目标",
    "2–6 位玩家各有 1500 现金，开局没有道具。掷争先骰决定首位，随后按座次行动。全桌有人确认破产，或全部地产第一次售出后再完成十个完整轮次，按资产结算。",
    "这是保留踩地建设的本站改编：采用机会、命运和经典出狱方式，但不是原版的均匀建设、最后一人存活模式。现金仅为游戏币。",
  ],
  [
    "一个完整回合",
    "回合开始先处理出狱，再掷两颗骰子前进，也可用移动道具替代首次掷骰。买地、纳税、抽事件、付租等必须先处理，再结束回合。正向经过或到达起点领 200；后退、直接入狱不领。",
    "对子可在落点处理完后继续掷骰。连续第三次对子直接入狱，不执行这次移动。对子加掷仍属同一正常回合：不重置主动道具次数，也不让新道具提前可用。",
  ],
  [
    "购买与全桌拍卖",
    "落在无主地产可以按地价买下。拒绝或现金不足就交银行拍卖，包括刚拒买的玩家也能参与。首价最低 1，此后至少加 1，不能超过现金。",
    "出价后等其他人加价或退出；最高出价者不能退出。退出本次拍卖不能重进，无人出价就保留在银行。刚买或拍下的地不能当场普通升级。特价地契只用于正常落点购买，不用于拍卖。",
  ],
  [
    "租金与完整同色组",
    "完整同色组只让未开发空地的租金翻倍。有房屋或酒店时，直接使用地契相应档位，不再次翻倍。例如星港酒店仍收 2000，不收 4000。抵押地产不收租，其他未抵押同色空地仍可享受整组加成。",
    "车站拥有 1/2/3/4 座时租金 25/50/100/200；公共事业拥有一家为骰点 ×4，两家为 ×10。特殊机会列车事件收两倍车站租金，能源事件另掷骰按 ×10。移动道具没有骰点时，公共事业另掷租金骰。",
    "租客持有已可用的租金减免时，付款前有回应窗口，最多减 100，同一笔只能生效一次。没有可用租金牌时系统直接转账。",
  ],
  [
    "踩地建设、库存与售回",
    "必须本次到达一块原本属于自己的未抵押街道，才可付费升一级。不要求集齐同色或均匀建设；点开远处地契、刚收到交易地产、留在原处都不产生升级机会。",
    "银行共有 32 栋房屋、12 座酒店；四房后再付一次费用升级酒店，归还四房。建设许可例外：可远程建一栋房，正常费用减 50，最多四房。它占一次主动道具，但不替代普通踩地建设。",
    "建筑按地契建造成本的一半售回。酒店降成四房需银行有四栋房；库存不足可售回本地全部建筑。建设优惠是固定 50，不改变地契原价和之后的售回价。",
  ],
  [
    "抵押、交易与欠款",
    "卖光该块地的建筑后可抵押，取得地价一半；不要求卖光同组其他地产。赎回支付抵押本金加 10% 利息，不足一元向上取整。",
    "双方可自愿交易现金、地产和已可用道具，建筑随地产一起转移。接收抵押地可立即赎回，或先付 10% 利息保留抵押；之后赎回仍再付本金和利息。免费出狱卡可交易并用于出狱。",
    "现金不足先筹款：卖房、抵押、自愿交易，自己的回合还可使用一张收款道具。只有可变现资产仍不足才允许破产。摸走纸钞最多收对方现有现金，不制造额外债务。",
  ],
  [
    "机会与命运：如何抽牌",
    "两堆各 24 张：16 张经典事件、4 张随行锦囊、4 张新增事件。开局各自随机洗牌，之后从顶部抽取，执行后放回原堆底；不是每次独立随机抽。免费出狱卡留在手里，用掉或弃掉后才回原堆。",
    "随行锦囊让你从普通道具堆抽一张；这是唯一的普通道具发牌渠道。道具抽空则跳过，不额外补钱、不重新生成。初始牌堆奖励比例为 4/24，约 16.7%；出狱卡被持有时剩余牌堆的比例会变化。",
    "事件移动后照常处理落点，可能买地、付租、入狱或继续抽另一堆。例如机会后退三格，从 36 到 33 会继续抽命运。修缮按自己全部房屋、酒店计费；酒店只计酒店费用，不再加四房费用。",
    "临时行程可领取 25，或选前进 1–3 格。界面会显示每个落点，移动后正常处理；经过起点仍领 200。社区新增牌参考新版命运的生活题材，金额与文案为本站自定。",
  ],
  [
    "普通道具：等待期与响应",
    "仅 8 种普通道具、21 张实体牌，没有超级牌。刚获得或交易得到的普通道具，从你下个正常回合开始才可用。一个正常回合最多主动打一张，移动道具、购地优惠和建设许可都计算在内。被反制也用掉次数和牌。",
    "租金减免和当场举报属于响应牌，不占主动次数。举报只取消栈顶那张道具，没有附加入狱惩罚，也可被另一张举报反制；后出的先结算。不能举报机会、命运事件。",
    "道具声明后，所有人确认或 20 秒到期即结算。已确认放弃本次窗口不能再插入，出现新的出牌会开启新的响应窗口。回合结束手牌最多六张，包含保留的出狱卡；多出的牌由持牌者选弃，回各自牌堆底。",
  ],
  [
    "监狱与免费出狱",
    "只有前往监狱格、入狱事件或连续第三次对子会入狱，直接移动到 10 号格并取消加掷。普通经过或落在 10 号只是探访。经过、入狱、留狱都不发道具；没有超级监狱。",
    "自己的回合开始时，可先支付 50 或使用免费出狱卡，然后正常掷骰。也可尝试对子：成功则出狱并按该次点数移动，但不额外加掷。",
    "前两次没掷出对子就结束这回合；第三次失败必须先付 50，再按刚才的点数移动。现金不足先筹款，偿清后继续这次移动，不会重掷。出狱卡不受普通道具等待期和每回合一张限制。",
  ],
  [
    "税格、休息与结算",
    "所得税 200，奢侈税 100，都付给银行。中央公园只是免费休息，不领罚款奖池。",
    "首位确认破产触发结算，破产者不参与胜负比较；其余人按现金 + 地产原价（抵押计一半）+ 建筑原价 − 尚未支付的出狱费 50 排名。相同时先比现金，再比未抵押地价，仍相同则共同获胜。",
    "全部地产首次有主后，先结束触发当轮，再走十个完整轮次。倒计数不会因地产之后转手而重置；棋桌会显示最终轮次。",
  ],
  [
    "联机、教学和版本",
    "每人使用自己的浏览器，用昵称加入，无需账号。刷新、短暂断网后可恢复；清除 Cookie 或换设备不能接管原座位。除 20 秒响应窗口外，其余操作没有自动托管，离线玩家须返回。",
    "教学使用真实棋桌和两个模拟玩家，固定骰点、预设手牌只用于教学，并逐步注明。其他选项保留，红圈指示本步允许的操作。",
    "新房间和再开一局使用本版。更新前已经创建的房间保留原规则，避免中途更换卡牌效果；在旧房间打开手册仍会看到对应旧规则。",
  ],
];
export default function BalancedManual() {
  const [tab, setTab] = useState("规则"),
    [query, setQuery] = useState(""),
    [deck, setDeck] = useState("all");
  const q = query.trim().toLowerCase();
  const match = (s: string) => s.toLowerCase().includes(q);
  const chapters = CHAPTERS.filter((c) => match(c.join(""))),
    events = BALANCED_EVENTS.filter(
      (c) => (deck === "all" || c.deck === deck) && match(c.title + c.body),
    ),
    items = BALANCED_ITEMS.filter((c) => match(c.title + c.body)),
    properties = SPACES.filter((s) => s.price && match(s.name + s.en));
  const empty = !(tab === "规则"
    ? chapters.length
    : tab === "机会与命运"
      ? events.length
      : tab === "普通道具"
        ? items.length
        : properties.length);
  return (
    <div className="world-manual">
      <nav>
        {["规则", "机会与命运", "普通道具", "地产图鉴"].map((t) => (
          <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      <input
        aria-label="搜索大富翁手册"
        placeholder="搜索：出狱、优惠、维修、卡牌名称…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p className="jail-manual-intro">
        机会与命运 · 每人 1500，开局不发道具。保留踩地建设，整组仅空地租金翻倍。
      </p>
      {tab === "规则" ? (
        <>
          <div className="jail-rules-index">
            {CHAPTERS.map(([t], i) => (
              <a key={t} href={`#balanced-rule-${i}`}>
                {i + 1}. {t}
              </a>
            ))}
          </div>
          {chapters.map(([title, ...paras]) => (
            <section id={`balanced-rule-${CHAPTERS.findIndex((c) => c[0] === title)}`} key={title}>
              <h3>{title}</h3>
              {paras.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </section>
          ))}
        </>
      ) : tab === "机会与命运" ? (
        <>
          <label className="world-field">
            事件牌堆
            <select aria-label="事件牌堆" value={deck} onChange={(e) => setDeck(e.target.value)}>
              <option value="all">全部 48 张</option>
              <option value="chance">机会 24 张</option>
              <option value="chest">命运 24 张</option>
            </select>
          </label>
          <div className="jail-manual-grid">
            {events.map((c) => (
              <EventFace key={c.id} card={c} />
            ))}
          </div>
        </>
      ) : tab === "普通道具" ? (
        <>
          <p>8 种 · 21 张。道具使用后回普通牌堆底，只有随行锦囊能再次抽出。</p>
          <div className="jail-manual-grid">
            {items.map((c) => (
              <CardFace key={c.id} id={c.id} footer={`牌堆中 ${c.copies} 张`} />
            ))}
          </div>
        </>
      ) : (
        <div className="world-property-catalog">
          {properties.map((s) => (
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
                {s.group !== undefined ? ` · 每级建筑 ${GROUPS[s.group].cost}` : ""}
              </p>
              <small>
                {s.rent
                  ? `空地 / 1房 / 2房 / 3房 / 4房 / 酒店：${s.rent.join(" / ")}`
                  : s.kind === "rail"
                    ? "租金：25 / 50 / 100 / 200"
                    : "租金：骰点 ×4 或 ×10"}
              </small>
              {s.rent && (
                <p>完整同色组：{s.rent.map((n, i) => (i === 0 ? n * 2 : n)).join(" / ")}</p>
              )}
            </article>
          ))}
        </div>
      )}
      {empty && (
        <div className="manual-search-empty" role="status">
          没有找到相关内容。
          <button
            className="text-button"
            onClick={() => {
              setQuery("");
              setDeck("all");
            }}
          >
            清除筛选
          </button>
        </div>
      )}
      <footer>
        经典事件与出狱、租金参考{" "}
        <a
          href="https://www.hasbro.com/common/instruct/Monopoly_Vintage.pdf"
          target="_blank"
          rel="noreferrer"
        >
          Hasbro 说明书
        </a>
        ；社区题材参考{" "}
        <a href="https://hasbro.gcs-web.com/node/32896" target="_blank" rel="noreferrer">
          2021 命运牌更新公告
        </a>
        。新增八张事件、道具数值和踩地建设为本站改编，非官方产品。
      </footer>
    </div>
  );
}
