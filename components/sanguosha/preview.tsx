"use client";
import { useReducer, useState } from "react";
import { ENABLED_GENERALS } from "@/lib/sanguosha/skills";
import { ArrowLeft, BookOpen, RotateCcw, Search, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  CARDS,
  GENERALS,
  ROLES,
  EDITION,
  cardById,
  type CardDefinition,
  type General,
} from "@/lib/sanguosha/catalog";
import {
  createPreview,
  previewReducer,
  expectedCard,
  canConfirm,
} from "@/lib/sanguosha/preview";

function CardArt({ card }: { card: CardDefinition }) {
  return (
    <svg
      className="sgs-card-art"
      viewBox={`${card.column * 136} ${card.row * 191} 136 190`}
      role="img"
      aria-label={`${card.name}原版牌面`}
    >
      <image href="/sanguosha/cards.webp" width="2046" height="2015" />
    </svg>
  );
}
function Health({ hp, max }: { hp: number; max: number }) {
  return (
    <span className="sgs-health" aria-label={`体力 ${hp} / ${max}`}>
      <span aria-hidden="true">
        {Array.from({ length: max }, (_, i) => (
          <i key={i} className={i < hp ? "" : "empty"} />
        ))}
      </span>
      <small>
        {hp} / {max}
      </small>
    </span>
  );
}
export default function Preview() {
  const [state, dispatch] = useReducer(
    previewReducer,
    undefined,
    createPreview,
  );
  const [tab, setTab] = useState("table");
  const [query, setQuery] = useState("");
  const [faction, setFaction] = useState("全部");
  const [kind, setKind] = useState("全部");
  const [detail, setDetail] = useState<General | CardDefinition | null>(null);
  const current = expectedCard(state);
  const prompts = {
    attack: "选中「杀」，再点右邻，确认出牌。",
    respond: "右邻对你使用了杀。选中「闪」，确认响应。",
    heal: "回到你的出牌阶段。选中「桃」，回复一点体力。",
    complete: "操作体验完成。可以重新练习，或翻阅武将与牌面。",
  };
  const generalList = GENERALS.filter(
    (g) =>
      (faction === "全部" || g.faction === faction) &&
      (g.name + g.skills.join("")).includes(query.trim()),
  );
  const cardList = CARDS.filter(
    (c) =>
      (kind === "全部" || c.kind === kind) &&
      (c.name + c.summary).includes(query.trim()),
  );
  return (
    <main className="sgs-shell">
      <header className="sgs-top">
        <a href="/">
          <ArrowLeft size={16} />
          棋牌室
        </a>
        <span>桌上风云 · 壹</span>
        <b>开发预览</b>
      </header>
      <section className="sgs-heading">
        <div>
          <p className="sgs-eyebrow">{EDITION}</p>
          <h1>
            三国杀<span>身份之争，尽在方寸。</span>
          </h1>
        </div>
        <p>
          原版武将与牌面 · 本地操作演示
          <br />
          <small><a href="/sanguosha">进入五人联机版（{ENABLED_GENERALS.length} 将）</a> · 此页仍是独立演示</small>
        </p>
      </section>
      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v);
          setQuery("");
        }}
        className="sgs-tabs"
      >
        <TabsList className="sgs-tab-list">
          <TabsTrigger value="table">牌桌预览</TabsTrigger>
          <TabsTrigger value="generals">武将廿五</TabsTrigger>
          <TabsTrigger value="cards">牌面图鉴</TabsTrigger>
          <TabsTrigger value="roles">身份</TabsTrigger>
        </TabsList>
        <TabsContent value="table">
          <div className="sgs-table-heading">
            <p>
              <b>五人桌 · 操作样板</b>
              <span>席位为演示摆设，邻座响应为固定脚本。</span>
            </p>
            <button
              className="sgs-text-button"
              onClick={() => dispatch({ type: "reset" })}
            >
              <RotateCcw size={16} />
              重新练习
            </button>
          </div>
          <section className="sgs-table" aria-label="本地练习牌桌">
            <div className="sgs-opponents">
              {[15, 7, 24, 1].map((index, i) => {
                const g = GENERALS[index];
                return (
                  <button
                    key={g.id}
                    className={`sgs-seat ${state.target === "neighbor" && i === 3 ? "selected" : ""}`}
                    aria-label={`${i === 3 ? "右邻" : "演示席 " + (i + 1)} ${g.name}${i === 3 ? "，选择出牌目标" : "，查看武将"}`}
                    aria-pressed={
                      i === 3 ? state.target === "neighbor" : undefined
                    }
                    onClick={() =>
                      i === 3 && state.phase === "attack" && state.selected
                        ? dispatch({ type: "target", target: "neighbor" })
                        : setDetail(g)
                    }
                  >
                    <img src={g.art} alt={g.name} width={574} height={761} />
                    <div>
                      <small>
                        {i === 3 ? "右邻 · 距离 1" : `演示席 ${i + 1}`}
                      </small>
                      <strong>{g.name}</strong>
                      <Health hp={g.hp} max={g.hp} />
                      <span className="sgs-hidden">身份未公开</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="sgs-table-center">
              <span className="sgs-seal" aria-hidden="true">
                三<br />国
              </span>
              <div>
                <p className="sgs-eyebrow">
                  {state.phase === "respond"
                    ? "响应窗口"
                    : state.phase === "complete"
                      ? "练习完成"
                      : "你的出牌阶段"}
                </p>
                <h2>
                  {state.phase === "attack"
                    ? "先出一张杀。"
                    : state.phase === "respond"
                      ? "以闪化解。"
                      : state.phase === "heal"
                        ? "用桃回复。"
                        : "方寸之间，进退有序。"}
                </h2>
                <p role="status" aria-live="polite">
                  {prompts[state.phase]}
                </p>
              </div>
              <div className="sgs-discard">
                <small>你的已用牌 · {state.discarded.length}</small>
                {state.discarded.length > 0 ? (
                  <CardArt card={cardById(state.discarded.at(-1)!)} />
                ) : (
                  <span>
                    此处放置
                    <br />
                    已使用的牌
                  </span>
                )}
              </div>
            </div>
            <div className="sgs-player">
              <div className="sgs-player-info">
                <span className="sgs-player-stamp">你</span>
                <div>
                  <strong>练习席</strong>
                  <small>不启用武将技能</small>
                  <Health hp={state.hp} max={4} />
                </div>
              </div>
              <div className="sgs-hand" aria-label="你的手牌">
                {state.hand.map((id) => (
                  <button
                    key={id}
                    className={`sgs-hand-card ${state.selected === id ? "selected" : ""}`}
                    aria-pressed={state.selected === id}
                    disabled={id !== current}
                    onClick={() => dispatch({ type: "card", card: id })}
                    aria-label={`选择${cardById(id).name}`}
                  >
                    <CardArt card={cardById(id)} />
                    <span>
                      {cardById(id).name}
                      {state.selected === id ? " · 已选" : ""}
                    </span>
                  </button>
                ))}
                {state.phase === "complete" && (
                  <p>
                    三张练习牌已使用完毕。
                    <br />
                    <button
                      className="sgs-text-button"
                      onClick={() => setTab("cards")}
                    >
                      查看完整牌面图鉴
                    </button>
                  </p>
                )}
              </div>
            </div>
          </section>
          <div className="sgs-action-bar">
            <p>
              {state.selected
                ? `已选 ${cardById(state.selected).name}${state.target ? " · 目标：右邻" : ""}`
                : state.phase === "complete"
                  ? "练习已完成"
                  : "点击手牌开始操作"}
              <small>
                {state.phase === "attack"
                  ? "先选牌，再选目标；确认之前不会消耗手牌。"
                  : "按提示完成本地演示。"}
              </small>
            </p>
            <div>
              <button
                className="sgs-secondary"
                disabled={!state.selected}
                onClick={() => dispatch({ type: "cancel" })}
              >
                <X size={16} />
                取消
              </button>
              <button
                className="sgs-primary"
                disabled={!canConfirm(state)}
                onClick={() => dispatch({ type: "confirm" })}
              >
                {state.phase === "respond" ? "确认响应" : "确认出牌"}
              </button>
            </div>
          </div>
          <details className="sgs-log">
            <summary>本次操作记录 · {state.log.length} 条</summary>
            <ol>
              {state.log.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>
          </details>
        </TabsContent>
        <TabsContent value="generals">
          <div className="sgs-catalog-heading">
            <div>
              <h2>二十五位，四方英雄。</h2>
              <p>经典标准武将名单与技能名。原版数字插画，非实体整卡扫描。</p>
            </div>
            <label className="sgs-search">
              <Search size={18} />
              <input
                aria-label="搜索武将或技能"
                placeholder="搜索武将、技能"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="sgs-filters" aria-label="筛选势力">
            {["全部", "蜀", "魏", "吴", "群"].map((f) => (
              <button
                key={f}
                aria-pressed={faction === f}
                onClick={() => setFaction(f)}
              >
                {f}
              </button>
            ))}
            <small>{generalList.length} 位</small>
          </div>
          <div className="sgs-generals">
            {generalList.map((g) => (
              <button
                className="sgs-general"
                key={g.id}
                onClick={() => setDetail(g)}
              >
                <div>
                  <img
                    src={g.art}
                    alt={g.name}
                    width={574}
                    height={761}
                    loading="lazy"
                  />
                  <span>{g.faction}</span>
                </div>
                <h3>{g.name}</h3>
                <p>{g.skills.join(" · ")}</p>
                <Health hp={g.hp} max={g.hp} />
              </button>
            ))}
          </div>
          {!generalList.length && (
            <p className="sgs-empty">没有找到对应武将，试试其他名字或势力。</p>
          )}
        </TabsContent>
        <TabsContent value="cards">
          <div className="sgs-catalog-heading">
            <div>
              <h2>一牌一策。</h2>
              <p>
                30 种标准牌＋2 种 EX 装备；此处按牌名浏览，不代表完整牌堆配比。
              </p>
            </div>
            <label className="sgs-search">
              <Search size={18} />
              <input
                aria-label="搜索牌名或用途"
                placeholder="搜索牌名、用途"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="sgs-filters" aria-label="筛选牌类">
            {["全部", "基本牌", "锦囊牌", "装备牌"].map((k) => (
              <button
                key={k}
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
              >
                {k}
              </button>
            ))}
            <small>{cardList.length} 种</small>
          </div>
          <div className="sgs-cards">
            {cardList.map((c) => (
              <button
                className="sgs-catalog-card"
                key={c.id}
                onClick={() => setDetail(c)}
              >
                <CardArt card={c} />
                <h3>{c.name}</h3>
                <small>
                  {c.kind}
                  {c.ex ? " · EX" : ""}
                </small>
              </button>
            ))}
          </div>
          {!cardList.length && (
            <p className="sgs-empty">没有找到对应牌面，试试其他牌名或类型。</p>
          )}
        </TabsContent>
        <TabsContent value="roles">
          <div className="sgs-catalog-heading">
            <div>
              <h2>明主公，藏身份。</h2>
              <p>
                经典身份局的四种身份。正式开局只公开主公，其余身份仅本人可见。
              </p>
            </div>
          </div>
          <div className="sgs-roles">
            {ROLES.map((role) => (
              <article key={role.id}>
                <svg
                  viewBox={`${role.x} 0 133 195`}
                  role="img"
                  aria-label={`${role.name}原版身份牌`}
                >
                  <image
                    href="/sanguosha/roles.webp"
                    width="891"
                    height="329"
                  />
                </svg>
                <h3>{role.name}</h3>
                <p>{role.goal}</p>
              </article>
            ))}
          </div>
          <p className="sgs-note">
            五人配置：1 主公、1 忠臣、2 反贼、1
            内奸。体力以清晰的标记显示；尚未找到完整实体体力卡扫描。
          </p>
        </TabsContent>
      </Tabs>
      <footer className="sgs-footer">
        <BookOpen size={16} />
        <span>本地开发预览 · 非官方改编 · 美术来自原版数字资源</span>
      </footer>
      <Dialog
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="sgs-detail">
          <DialogHeader>
            <DialogTitle>{detail?.name}</DialogTitle>
            <DialogDescription>
              {detail &&
                ("faction" in detail
                  ? `${detail.faction}势力 · 经典标准武将`
                  : `${detail.kind}${detail.ex ? " · EX" : ""}`)}
            </DialogDescription>
          </DialogHeader>
          {detail &&
            ("faction" in detail ? (
              <div className="sgs-general-detail">
                <img
                  src={detail.art}
                  alt={detail.name}
                  width={574}
                  height={761}
                />
                <div>
                  <Health hp={detail.hp} max={detail.hp} />
                  <h3>经典技能</h3>
                  <p>{detail.skills.join(" · ")}</p>
                  <small>
                    当前提供名单与原画预览；完整技能说明及结算会随规则引擎一并接入。
                  </small>
                </div>
              </div>
            ) : (
              <div className="sgs-card-detail">
                <CardArt card={detail} />
                <div>
                  <p>{detail.summary}</p>
                  <small>
                    规则速览为改写摘要，完整结算以之后的规则实现与测试为准。牌面保留原始分辨率，放大不会补出新细节。
                  </small>
                </div>
              </div>
            ))}
        </DialogContent>
      </Dialog>
    </main>
  );
}
