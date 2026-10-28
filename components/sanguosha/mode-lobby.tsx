"use client";
import { useEffect, useState } from "react";
import type { RoomAction, RoomSettings, RoomView } from "@/lib/sanguosha/room";
import type { GameMode } from "@/lib/sanguosha/modes";
import type { GeneralId } from "@/lib/sanguosha/skills";
import { GAME_MODES, MODE_INFO, teamLabel } from "@/lib/sanguosha/mode-info";
import { GENERALS } from "@/lib/sanguosha/catalog";
import { CardFace } from "./table-presentation";

export function ModeSettings({
  value,
  onChange,
  disabled = false,
}: {
  value: Required<RoomSettings>;
  onChange: (s: RoomSettings) => void;
  disabled?: boolean;
}) {
  return (
    <div className="sg-mode-settings">
      <label>
        玩法
        <select
          aria-label="玩法"
          disabled={disabled}
          value={value.mode}
          onChange={(e) => {
            const mode = e.target.value as GameMode;
            onChange({
              mode,
              playerCount: mode === "identity" ? 5 : MODE_INFO[mode].players[0],
              dualRenegade: false,
            });
          }}
        >
          {GAME_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {MODE_INFO[mode].name}
            </option>
          ))}
        </select>
      </label>
      {value.mode === "identity" && (
        <label>
          人数
          <select
            aria-label="人数"
            disabled={disabled}
            value={value.playerCount}
            onChange={(e) => onChange({ playerCount: Number(e.target.value), dualRenegade: false })}
          >
            {MODE_INFO.identity.players.map((n) => (
              <option key={n} value={n}>
                {n}人
              </option>
            ))}
          </select>
        </label>
      )}
      {value.mode === "identity" && [6, 8].includes(value.playerCount) && (
        <label>
          内奸配置
          <select
            aria-label="内奸配置"
            value={value.dualRenegade ? "double" : "single"}
            disabled={disabled}
            onChange={(e) => onChange({ dualRenegade: e.target.value === "double" })}
          >
            <option value="single">单内奸</option>
            <option value="double">双内奸（彼此独立）</option>
          </select>
        </label>
      )}
      <p className="sg-muted">
        {MODE_INFO[value.mode].edition} · {MODE_INFO[value.mode].summary}
      </p>
    </div>
  );
}
export function ModeSelection({
  room,
  act,
  busy,
  descriptions,
}: {
  room: RoomView;
  act: (a: RoomAction) => void;
  busy: boolean;
  descriptions: Record<string, string>;
}) {
  const [order, setOrder] = useState<GeneralId[]>([]);
  const offersKey = room.offers.join(",");
  useEffect(() => setOrder([]), [room.code, offersKey]);
  const s = room.selection,
    me = room.players.find((p) => p.id === room.you)!;
  const label = (id: string) => room.players.find((p) => p.id === id)?.name ?? "玩家";
  const hero = (id: GeneralId) => GENERALS.find((g) => g.id === id)!;
  const assembling = s?.stage === "lineup";
  const choose = (id: GeneralId) => {
    if (assembling)
      setOrder((o) => (o.includes(id) ? o.filter((x) => x !== id) : o.length < 3 ? [...o, id] : o));
    else act({ type: "select", general: id });
  };
  return (
    <section className="sg-paper sg-mode-selection">
      <h1>
        {s?.stage === "draft"
          ? "轮流选将"
          : s?.stage === "bid"
            ? "叫分争地主"
            : s?.stage === "first"
              ? "选择先行动方"
              : assembling
                ? room.mode === "duel"
                  ? "秘密安排三将出场顺序"
                  : "主帅部署三将"
                : room.offers.length
                  ? "选择你的武将"
                  : me.selected
                    ? "已选定，等待其他玩家"
                    : "等待选将"}
      </h1>
      <p>{MODE_INFO[room.mode].summary}</p>
      {room.mode !== "identity" && (
        <p className="sg-muted">
          {MODE_INFO[room.mode].edition}
          。沿用经典25将技能，不启用主公技。阵营公开，手牌及对方未公开的候选、出场顺序仍保密。
        </p>
      )}
      {s?.comparison.length ? (
        <details>
          <summary>翻牌比点结果</summary>
          <p>
            {s.comparison.map((x, i) => (
              <span key={i}>
                {label(x.id)}：{x.rank}　
              </span>
            ))}
          </p>
        </details>
      ) : null}
      {s?.actor && (
        <p role="status">
          当前等待：{label(s.actor)}
          {s.actor === room.you ? "（你）" : ""}
        </p>
      )}
      {s?.stage === "draft" && (
        <>
          <p>
            前六张明置、后四张暗置；点击一个位置，暗将选中后仅自己翻看。每次只提交一张，按
            1、2、2、2、2、1 的轮次取满各五将。
          </p>
          <div className="sg-generals sg-draft-pool">
            {s.pool.map((entry) => (
              <button
                key={entry.index}
                disabled={busy || s.actor !== room.you || !!entry.owner}
                onClick={() => act({ type: "draft", index: entry.index })}
              >
                {entry.general ? (
                  <img src={hero(entry.general).image} alt={hero(entry.general).name} />
                ) : (
                  <span className="sg-unknown-general" aria-label="暗置武将">
                    ?
                  </span>
                )}
                <strong>
                  {entry.general ? hero(entry.general).name : `暗将 ${entry.index - 5}`}
                </strong>
                <span>{entry.owner ? `${label(entry.owner)}已选` : "选择这个位置"}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {s?.stage === "bid" && (
        <>
          <p>
            先看自己的三张候选，再按顺序叫 1／2／3 分或不叫。必须高于之前的叫分，3
            分立即成为地主并追加两张候选；全员不叫则重新发候选。
          </p>
          <p>
            {s.bids
              .map((b) => `${label(b.id)}：${b.score ? b.score + "分" : "不叫"}`)
              .join(" · ") || "尚未有人叫分"}
          </p>
          <div className="sg-buttons">
            {[0, 1, 2, 3].map((score) => (
              <button
                key={score}
                disabled={
                  busy ||
                  s.actor !== room.you ||
                  (score > 0 && score <= Math.max(0, ...s.bids.map((b) => b.score)))
                }
                onClick={() => act({ type: "bid", score })}
              >
                {score ? `叫${score}分` : "不叫"}
              </button>
            ))}
          </div>
        </>
      )}
      {s?.stage === "first" && s.actor === room.you && (
        <div className="sg-buttons">
          {(["warm", "cool"] as const).map((team) => (
            <button key={team} disabled={busy} onClick={() => act({ type: "first-team", team })}>
              {team === "warm" ? "暖色方" : "冷色方"}先行动
            </button>
          ))}
        </div>
      )}
      {s?.stage === "first" && room.game && (
        <section aria-label="选择先手前的初始手牌">
          <h2>你的初始手牌</h2>
          <div className="sg-hand">
            {room.game.players
              .find((p) => p.id === room.you)
              ?.hand?.map((card) => (
                <span key={card.id}>
                  <CardFace card={card} />
                </span>
              ))}
          </div>
        </section>
      )}
      {room.offers.length > 0 && s?.stage !== "draft" && (
        <>
          {assembling && (
            <>
              <p>
                {room.mode === "duel"
                  ? "依次点选第1、2、3名出场武将；对手不会看到未出场的顺序。"
                  : "依次点选：主帅、己方较小座号前锋、己方较大座号前锋。只有主帅提交，双方全部部署后统一亮将。"}
              </p>
              <p role="status">
                {order.length
                  ? order.map((id, i) => `${i + 1}. ${hero(id).name}`).join(" → ")
                  : "尚未安排"}
              </p>
            </>
          )}
          <div className="sg-generals">
            {room.offers.map((id) => (
              <button
                key={id}
                disabled={busy || s?.stage === "bid" || s?.stage === "first"}
                aria-pressed={assembling ? order.includes(id) : undefined}
                onClick={() => choose(id)}
              >
                <img src={hero(id).image} alt={hero(id).name} />
                <strong>
                  {hero(id).name} · {hero(id).hp}体力
                </strong>
                <span>{descriptions[id] ?? hero(id).skills.join(" · ")}</span>
                <b>
                  {assembling
                    ? order.includes(id)
                      ? `第${order.indexOf(id) + 1}位 · 点击取消`
                      : "加入顺序"
                    : s?.stage === "bid"
                      ? "叫分前查看候选"
                      : `选择${hero(id).name}`}
                </b>
              </button>
            ))}
          </div>
          {assembling && (
            <div className="sg-buttons">
              <button
                className="sg-primary"
                disabled={busy || order.length !== 3}
                onClick={() => act({ type: "lineup", generals: order })}
              >
                确认三将顺序
              </button>
              <button disabled={busy || !order.length} onClick={() => setOrder([])}>
                重新安排
              </button>
            </div>
          )}
        </>
      )}
      <ul>
        {room.players.map((p) => (
          <li key={p.id}>
            {p.name}
            {p.id === room.you ? "（你）" : ""}：{p.selected ? "已就绪" : "准备中"}
            {p.general ? ` · ${hero(p.general).name}` : ""}
            {s?.teams[p.id]
              ? ` · ${teamLabel(room.mode, s.teams[p.id], Object.values(s.leaders).includes(p.id))}`
              : ""}
          </li>
        ))}
      </ul>
    </section>
  );
}
