"use client";
import { nextWarship } from "@/lib/seafarers-pirates";
import { useState } from "react";
import { ArrowLeft, BookOpen, Check, LockKeyhole } from "lucide-react";
import { DEVELOPMENT_CARDS, DEVELOPMENT_ORDER } from "@/lib/development-cards";
import { RESOURCES, LABEL, blankHand, type Resource } from "@/lib/board";
import { handCount, canAfford, type Action, type GameView } from "@/lib/game";
import DevelopmentCard from "./development-card";
import { ResourceSelect } from "./game-panels";

export default function DevPanel({
  g,
  send,
  busy,
  onClose,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  onClose: () => void;
}) {
  const [chosen, setChosen] = useState<string | null>(null),
    [r1, setR1] = useState<Resource>("wood"),
    [r2, setR2] = useState<Resource>("grain"),
    [catalog, setCatalog] = useState(false);
  const cards = g.players[g.self].dev || [],
    selected = cards.find((c) => c.id === chosen),
    canPlay = g.current === g.self && ["main", "roll"].includes(g.phase) && !g.devPlayed;
  const status = (card: (typeof cards)[number]) =>
    card.kind === "vp"
      ? "隐藏分数 · 已计入你的总分"
      : card.bought >= g.turn
        ? g.paired
          ? `本阶段新购 · 下次${g.paired.stage === 2 ? "主行动" : "额外行动"}可用`
          : "本回合新购 · 下次你的回合可用"
        : g.current !== g.self
          ? "等待你的回合"
          : g.devPlayed
            ? "本回合已使用过行动发展卡"
            : !["roll", "main"].includes(g.phase)
              ? "请先完成当前操作"
              : "现在可以使用";
  const resources = handCount(g.bank) === 0 ? [] : handCount(g.bank) === 1 ? [r1] : [r1, r2];
  const wanted = blankHand();
  for (const r of resources) wanted[r]++;
  const pirate = !!g.sea?.advanced?.forts;
  const available =
    selected?.kind === "knight" && pirate
      ? nextWarship(g, g.self) !== undefined
      : !selected || selected.kind !== "plenty" || canAfford(g.bank, wanted);
  function choose(card: (typeof cards)[number]) {
    setChosen(card.id);
    if (card.kind === "plenty") {
      const bankCards = RESOURCES.flatMap((r) => Array(g.bank[r]).fill(r) as Resource[]);
      setR1(bankCards[0] || "wood");
      setR2(bankCards[1] || bankCards[0] || "grain");
    }
  }
  return (
    <div className="development-panel">
      <div className="dev-panel-heading">
        <span>
          <LockKeyhole size={14} />
          只有你能看见手中的卡面
        </span>
        <button className="text-button" onClick={() => setCatalog((v) => !v)}>
          {catalog ? "返回我的手牌" : "查看全部卡牌"}
        </button>
      </div>
      {catalog ? (
        <>
          <p className="small-note">以下是卡牌说明。显示原始牌堆构成，不代表目前剩余数量。</p>
          <div className="development-grid">
            {DEVELOPMENT_ORDER.filter((kind) => !pirate || kind !== "vp").map((kind) => (
              <DevelopmentCard
                pirate={pirate}
                key={kind}
                kind={kind}
                status={`牌堆共 ${pirate && kind === "knight" ? (g.capacity > 4 ? 25 : g.players.length === 3 ? 14 : 19) : g.capacity > 4 ? { knight: 20, roads: 3, plenty: 3, monopoly: 3, vp: 5 }[kind] : DEVELOPMENT_CARDS[kind].count} 张`}
                compact
              />
            ))}
          </div>
        </>
      ) : selected ? (
        <div className="dev-selected">
          <button className="text-button" onClick={() => setChosen(null)}>
            <ArrowLeft size={15} />
            返回手牌
          </button>
          <div className="dev-choice-layout">
            <DevelopmentCard pirate={pirate} kind={selected.kind} status={status(selected)} />
            <div className="dev-choice-content">
              <h3>准备使用「{DEVELOPMENT_CARDS[selected.kind].name}」</h3>
              <ol>
                {(pirate && selected.kind === "knight"
                  ? [
                      "将连接主岛的普通船中，最靠近起点的一艘升级为战船。",
                      "不移动强盗或海盗，不累计最大骑士军队；此卡使用后移出。",
                    ]
                  : DEVELOPMENT_CARDS[selected.kind].steps
                ).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              {["monopoly", "plenty"].includes(selected.kind) && (
                <div className="dev-choices">
                  <label>{selected.kind === "plenty" ? "第一张资源" : "指定一种资源"}</label>
                  {(selected.kind !== "plenty" || resources.length > 0) && (
                    <ResourceSelect value={r1} onChange={setR1} label="第一种资源" />
                  )}
                  {selected.kind === "plenty" && resources.length > 1 && (
                    <>
                      <label>第二张资源</label>
                      <ResourceSelect value={r2} onChange={setR2} label="第二种资源" />
                    </>
                  )}
                  {selected.kind === "plenty" && (
                    <p className="bank-availability">
                      银行现有：{RESOURCES.map((r) => `${LABEL[r]} ${g.bank[r]}`).join(" · ")}
                    </p>
                  )}
                  {!available && (
                    <p className="form-error" role="status">
                      银行的这种资源不够，请调整选择。
                    </p>
                  )}
                </div>
              )}
              <p className="card-caution">
                {pirate && selected.kind === "knight"
                  ? "需要一艘连接主岛的普通船。战船用于舰队防御和要塞进攻。"
                  : DEVELOPMENT_CARDS[selected.kind].note}
              </p>
              <button
                className="primary"
                disabled={busy || !canPlay || selected.bought >= g.turn || !available}
                onClick={async () => {
                  if (
                    await send({ type: "play-dev", cardId: selected.id, resource: r1, resources })
                  )
                    onClose();
                }}
              >
                确认使用
                <Check size={18} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {!cards.length ? (
            <div className="empty-development">
              <div className="card-back" />
              <div>
                <BookOpen size={25} />
                <h3>你还没有发展卡</h3>
                <p>
                  购买费用：1 羊毛 + 1 麦子 + 1 矿石。
                  <br />
                  你会随机获得一种发展卡。
                </p>
                <button className="text-button" onClick={() => setCatalog(true)}>
                  查看{pirate ? 4 : 5}种发展卡
                </button>
              </div>
            </div>
          ) : (
            <div className="development-grid">
              {cards.map((card) => (
                <DevelopmentCard
                  pirate={pirate}
                  key={card.id}
                  kind={card.kind}
                  status={status(card)}
                >
                  {card.kind !== "vp" && (
                    <button
                      className="card-action"
                      disabled={busy || !canPlay || card.bought >= g.turn}
                      onClick={() => choose(card)}
                    >
                      使用这张卡
                    </button>
                  )}
                </DevelopmentCard>
              ))}
            </div>
          )}
        </>
      )}
      <div className="dev-timing-note">
        <BookOpen size={17} />
        <p>
          {pirate
            ? "海盗群岛中，骑士用于升级战船。三人移除胜利点卡，四至六人将它们作为额外骑士；本场景无隐藏胜利点卡。"
            : g.paired
              ? "主行动、额外行动各最多使用 1 张行动发展卡。新买的卡可以在下次自己的另一种行动中使用，同一阶段不能立即用。胜利点自动计分。"
              : "每回合最多使用 1 张行动发展卡；掷骰前也能使用。新购买的行动卡须等下次轮到你。胜利点卡会自动计分。"}
        </p>
      </div>
    </div>
  );
}
