"use client";
import { useState, useEffect } from "react";
import {
  Crown,
  Shield,
  Swords,
  Eye,
  EyeOff,
  ScrollText,
  Check,
  X,
  Lock,
  Flag,
  Sparkles,
  Drama,
  Mic,
  ArrowRight,
} from "lucide-react";
import {
  ROLES,
  SIZES,
  EVIL,
  threshold,
  type Role,
  type View,
  type Action,
} from "@/lib/avalon/game";
import { Modal } from "../game-panels";
const ICON = {
  merlin: Sparkles,
  percival: Eye,
  loyal: Shield,
  assassin: Swords,
  morgana: Drama,
  mordred: Crown,
  oberon: EyeOff,
  minion: Flag,
};
const phaseName = {
  lobby: "等待入座",
  reveal: "确认身份",
  "team-discussion": "选队前发言",
  team: "队长组队",
  discussion: "选队后发言",
  vote: "全员表决",
  "vote-result": "表决结果",
  quest: "执行任务",
  "quest-result": "任务结果",
  assassinate: "最终刺杀",
  finished: "对局结束",
};
export function RoleCard({ role }: { role: Role }) {
  const r = ROLES[role],
    Icon = ICON[role];
  return (
    <article
      className={"av-role av-identity-card " + (r.evil ? "evil" : "good")}
      aria-label={r.name + "身份牌"}
    >
      <div className="av-role-art">
        <img
          src={"/avalon-roles/" + role + "-v2.webp"}
          alt={r.name + "人物插画"}
          width={480}
          height={720}
          loading="lazy"
          decoding="async"
        />
        <span className="av-role-seal" aria-hidden="true">
          <Icon size={22} />
        </span>
      </div>
      <div className="av-role-copy">
        <small>{r.evil ? "邪恶阵营" : "正义阵营"}</small>
        <h3>{r.name}</h3>
        <p>{r.text}</p>
      </div>
    </article>
  );
}
const chapters = [
  [
    "开局与胜负",
    "5–10 人，房间人数到齐后开始。开局随机排列座位并分配身份，首任队长随机决定，此后按本局座位顺序轮换。正义需要三次任务成功，并保护梅林免于刺杀。邪恶有三种赢法：三次任务失败、同一任务连续五支队伍被否决、最后刺中梅林。",
  ],
  [
    "身份与私人信息",
    "梅林看见除莫德雷德以外的邪恶玩家，包括奥伯伦。派西维尔看见梅林与莫甘娜的候选名单，无法区分。除奥伯伦外，邪恶成员互相认识，但不知道同伴的具体特殊角色。奥伯伦既不认识同伴，也不被同伴认识。对局中不要分享身份页面或截图。",
  ],
  [
    "队长与表决",
    "规则允许在组队前后讨论，没有固定的逐人发言顺序。网站新房间和重赛采用：先从队长起按座位顺序发言一圈，再由队长提名，直接全员投票；选队后不再安排第二轮发言，由本人点“结束发言”交接。这是方便线上交接的桌规，并非官方要求逐人发言；旧对局保留原流程。语音请使用你们的通话工具。队长允许不带自己。所有玩家都要表决，包括队长和未入队的人。严格超过半数赞成才通过，平票也算否决。所有票封存后统一公布每个人的表决；提交后不能更改。队伍被否决后换队长，任务次数不变；通过后连续否决次数清零。",
  ],
  [
    "任务牌与特殊轮次",
    "只有入队玩家提交任务牌。正义必须成功，邪恶可以成功或失败。收齐后只公布成功和失败张数，出牌者始终不公开。通常一张失败就令任务失败；7–10 人的第四次任务需要两张失败，第五次恢复一张。网站不会按提交顺序展示任务牌。",
  ],
  [
    "刺杀梅林",
    "三次任务成功后，身份继续保密。邪恶阵营可以讨论，由刺客选择并最终确认一位玩家。刺中梅林邪恶获胜，否则正义获胜。刺杀不可撤回；结束后全体身份公开，但不公开任务出牌者。",
  ],
  [
    "角色配置",
    "默认推荐：5–6 人用梅林、派西维尔、刺客、莫甘娜，其余补忠臣；7–9 人额外加入莫德雷德，剩余补普通角色；10 人同样组合并补一名爪牙。房主可以调整四种可选角色，梅林和刺客固定。五人加入派西维尔时需搭配莫甘娜或莫德雷德。不同组合影响难度，推荐配置不是胜率保证。本版暂不包含湖中仙女、兰斯洛特与其他扩展。",
  ],
  [
    "联机、计时与重连",
    "无需登录，以浏览器的本机座位凭证重连。换设备或清除浏览器数据不能自动找回座位。对局中不允许中途换人或移除玩家；朋友断线后请等待重连。“离开棋桌”返回首页并保留座位和身份，可点“回到上次棋桌”继续；等待房间的“离开房间”会释放座位。每人发言提示默认关闭；开启后仅提醒，由本人结束发言，不替人投票、出任务牌或刺杀。语音使用你们自己的通话工具。",
  ],
  ["完整角色卡", ""],
];
export function Manual({ open, close }: { open: boolean; close: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <Modal
      open={open}
      onClose={close}
      title="阿瓦隆玩法手册"
      description="经典规则 · 5–10 人"
      wide
      className="av-manual"
    >
      <div className="av-manual-layout">
        <label className="av-manual-chapter">
          手册章节
          <select value={index} onChange={(e) => setIndex(+e.target.value)}>
            {chapters.map((c, i) => (
              <option key={c[0]} value={i}>
                {String(i + 1).padStart(2, "0")} {c[0]}
              </option>
            ))}
          </select>
        </label>
        <nav aria-label="手册章节">
          {chapters.map((c, i) => (
            <button
              key={c[0]}
              className={index === i ? "selected" : ""}
              onClick={() => setIndex(i)}
            >
              {String(i + 1).padStart(2, "0")} {c[0]}
            </button>
          ))}
        </nav>
        <article key={index}>
          <h2>{chapters[index][0]}</h2>
          {index === 7 ? (
            <div className="av-role-catalog">
              {(Object.keys(ROLES) as Role[]).map((r) => (
                <RoleCard key={r} role={r} />
              ))}
            </div>
          ) : (
            <p>{chapters[index][1]}</p>
          )}
          {index === 0 && (
            <table>
              <caption>任务人数与阵营</caption>
              <thead>
                <tr>
                  <th>玩家</th>
                  <th>正义 / 邪恶</th>
                  <th>五次任务人数</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(SIZES).map(([n, s]) => (
                  <tr key={n}>
                    <th>{n}</th>
                    <td>
                      {+n - EVIL[+n]} / {EVIL[+n]}
                    </td>
                    <td>{s.join(" · ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="av-fine">
            规则依据：
            <a
              href="https://indieboardsandcards.com/our-games/the-resistance-avalon/"
              target="_blank"
              rel="noreferrer"
            >
              Indie Boards & Cards《The Resistance: Avalon》
            </a>
            。非官方改编，原创美术。
          </p>
        </article>
      </div>
    </Modal>
  );
}
export function Table({
  g,
  send,
  busy,
  expected,
}: {
  g: View;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  expected?: Action;
}) {
  const [identity, setIdentity] = useState(false),
    [team, setTeam] = useState<number[]>([]),
    [confirm, setConfirm] = useState<Action | null>(null),
    [target, setTarget] = useState<number | null>(null),
    [now, setNow] = useState(Date.now());
  useEffect(() => {
    setTeam([]);
    setTarget(null);
    setConfirm(null);
  }, [g.phase, g.quests.length, g.leader]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) setIdentity(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const beforeTeam = g.phase === "team-discussion",
    speaking = beforeTeam || g.phase === "discussion";
  const speaker = g.speech?.order[g.speech.index] ?? null,
    nextSpeaker = g.speech?.order[(g.speech.index ?? 0) + 1] ?? null;
  const mine = g.self === g.leader,
    submitted = g.submitted.includes(g.self),
    quest = g.quests.length,
    need = SIZES[g.capacity][Math.min(quest, 4)],
    hi = (type: string) => (expected?.type === type ? " guide-emphasis" : ""),
    names = (ids: number[]) => ids.map((i) => g.players[i].name).join("、");
  const hint =
    g.phase === "reveal"
      ? "请私下查看身份与名单，然后确认。"
      : g.phase === "team"
        ? `${g.players[g.leader].name} 选择 ${need} 位队员。`
        : speaking && speaker !== null
          ? `${g.players[speaker].name} 正在发言，其他人请先等待。`
          : g.phase === "vote"
            ? "每个人都要表决；全部提交后统一翻开。"
            : g.phase === "quest"
              ? "只有队员出任务牌；不公开每张牌的主人。"
              : g.phase === "assassinate"
                ? "三次任务成功。身份继续保密，等待刺客最终指认。"
                : g.phase === "finished"
                  ? g.reason
                  : "先查看结果，再由本次队长继续。";
  return (
    <div className="av-table">
      <section
        className={
          "av-main" + (!["team", "assassinate"].includes(g.phase) ? " av-action-first" : "")
        }
      >
        <header className="av-status">
          <div>
            <small>
              第{" "}
              {Math.min(
                quest + (["quest-result", "assassinate", "finished"].includes(g.phase) ? 0 : 1),
                5,
              )}{" "}
              次任务 · {phaseName[g.phase]}
            </small>
            <h2>
              {g.phase === "finished"
                ? g.winner === "good"
                  ? "正义获胜"
                  : "邪恶获胜"
                : g.phase === "assassinate"
                  ? "梅林能否幸存？"
                  : "圆桌议事"}
            </h2>
            <p>{hint}</p>
          </div>
          <button className="av-private" onClick={() => setIdentity(true)}>
            <Eye size={18} />
            查看我的身份
          </button>
        </header>
        <div className="av-quests" aria-label="五次任务">
          {SIZES[g.capacity].map((size, i) => {
            const q = g.quests[i];
            return (
              <div
                key={i}
                className={q ? (q.success ? "success" : "failure") : i === quest ? "current" : ""}
              >
                <span>{i + 1}</span>
                <strong>{q ? (q.success ? "成功" : "失败") : size + " 人"}</strong>
                <small>
                  {q
                    ? q.fails + " 张失败"
                    : threshold(g.capacity, i) === 2
                      ? "需 2 张失败"
                      : "1 张失败即败"}
                </small>
              </div>
            );
          })}
        </div>
        <div className="av-rejects">
          <span>连续否决</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <i key={n} className={g.rejects >= n ? "filled" : ""}>
              {n}
            </i>
          ))}
          <small>第 5 次，邪恶获胜</small>
        </div>
        <div className="av-seats" aria-label="圆桌座位">
          <div className="av-table-mark" aria-hidden="true">
            <span />
            <Shield size={19} />
            <span>圆桌席位</span>
            <span />
          </div>
          {g.players.map((p, i) => (
            <button
              key={p.id}
              className={
                "av-seat " +
                (g.team.includes(i) || team.includes(i) ? "on-team " : "") +
                (g.leader === i ? "leader " : "") +
                (speaking && speaker === i ? "speaking " : "") +
                (expected?.team?.includes(i) || expected?.target === i ? "guide-emphasis" : "")
              }
              aria-pressed={
                g.phase === "team"
                  ? team.includes(i)
                  : g.phase === "assassinate"
                    ? target === i
                    : g.team.includes(i)
              }
              disabled={
                busy ||
                (!!expected &&
                  ((g.phase === "team" && !expected.team?.includes(i)) ||
                    (g.phase === "assassinate" && expected.target !== i))) ||
                !(
                  (g.phase === "team" && mine) ||
                  (g.phase === "assassinate" && g.self === g.assassin)
                )
              }
              onClick={() =>
                g.phase === "team"
                  ? setTeam(
                      team.includes(i)
                        ? team.filter((x) => x !== i)
                        : team.length < need
                          ? [...team, i]
                          : team,
                    )
                  : setTarget(i)
              }
            >
              <span className="av-seat-number">{i + 1}</span>
              {g.leader === i && <Crown size={18} />}
              <strong>
                {p.name}
                {i === g.self && p.name !== "你" ? " · 你" : ""}
              </strong>
              <small>
                {speaking && speaker === i
                  ? "正在发言"
                  : g.revealed
                    ? ROLES[g.revealed[i]].name
                    : g.phase === "reveal"
                      ? g.ack.includes(i)
                        ? "已确认"
                        : "查看身份中"
                      : g.submitted.includes(i)
                        ? "已封存"
                        : g.team.includes(i)
                          ? "任务队员"
                          : g.leader === i
                            ? "本次队长"
                            : "圆桌成员"}
              </small>
            </button>
          ))}
        </div>
        <section className="av-actions" aria-label="当前操作">
          {g.phase === "reveal" &&
            (g.ack.includes(g.self) ? (
              <p>
                <Lock />
                身份已确认，等待其他玩家。
              </p>
            ) : (
              <button
                className={"primary" + hi("ack")}
                disabled={busy}
                onClick={() => setIdentity(true)}
              >
                查看并确认身份
              </button>
            ))}
          {g.phase === "team" && (
            <>
              <p>
                本轮需要 <b>{need} 人</b>
                {mine ? `，已选 ${team.length} 人` : "，等待队长提交"}。
              </p>
              {!g.orderedDiscussion && g.discussionSeconds > 0 && (
                <div className="av-countdown" role="timer">
                  讨论提示：
                  {Math.max(
                    0,
                    g.discussionSeconds - Math.floor((now - g.discussionStarted) / 1000),
                  )}{" "}
                  秒 <small>到时不代替任何人操作</small>
                </div>
              )}
              {mine && (
                <button
                  className={"primary" + hi("propose")}
                  disabled={busy || team.length !== need}
                  onClick={() => setConfirm({ type: "propose", team })}
                >
                  {g.discussionBeforeTeam
                    ? "提名并开始投票"
                    : g.orderedDiscussion
                      ? "提名并讨论队伍"
                      : "提交这支队伍"}
                </button>
              )}
            </>
          )}
          {speaking && g.speech && speaker !== null && (
            <section className="av-speech" aria-label="依次发言">
              <div className="av-speech-current" role="status" aria-live="polite">
                <span className="av-speech-token">
                  <Mic size={24} />
                </span>
                <div>
                  <small>
                    第 {g.speech.index + 1} / {g.capacity} 位 ·{" "}
                    {speaker === g.self ? "轮到你了" : "当前发言者"}
                  </small>
                  <h3>{g.players[speaker].name} 正在发言</h3>
                </div>
              </div>
              <p>
                {beforeTeam
                  ? "还未确定队伍。先交流判断和人选建议，发言结束后由队长选人。"
                  : `提名队伍：${names(g.team)}。谈谈你对这支队伍的判断。`}
              </p>
              <ol className="av-speech-order" aria-label="本轮发言顺序">
                {g.speech.order.map((seat, i) => (
                  <li
                    key={seat}
                    className={
                      i < g.speech!.index ? "done" : i === g.speech!.index ? "current" : ""
                    }
                    aria-current={i === g.speech!.index ? "step" : undefined}
                  >
                    <span>{i + 1}</span>
                    {g.players[seat].name}
                    <small>
                      {i < g.speech!.index ? "已发言" : i === g.speech!.index ? "发言中" : "等待"}
                    </small>
                  </li>
                ))}
              </ol>
              {g.discussionSeconds > 0 && (
                <div className="av-countdown" role="timer">
                  本次发言提示：
                  {Math.max(
                    0,
                    g.discussionSeconds - Math.floor((now - g.discussionStarted) / 1000),
                  )}{" "}
                  秒 <small>到时仅提醒，由本人结束发言。</small>
                </div>
              )}
              {speaker === g.self ? (
                <button
                  className={"primary" + hi("end-speech")}
                  disabled={busy}
                  onClick={() => send({ type: "end-speech" })}
                >
                  结束发言 <ArrowRight size={18} />
                </button>
              ) : (
                <p className="av-speech-wait">等待 {g.players[speaker].name} 结束发言。</p>
              )}
              <p className="av-fine">
                {nextSpeaker === null
                  ? beforeTeam
                    ? "本位结束后，交给队长选择队员。"
                    : "本位结束后，全员开始秘密投票。"
                  : `下一位：${g.players[nextSpeaker].name}。`}
                请使用你们自己的语音通话。
              </p>
            </section>
          )}
          {g.phase === "vote" && (
            <>
              <p>队伍：{names(g.team)}</p>
              {submitted ? (
                <p className="av-sealed">
                  <Lock />
                  你的{g.ownChoice ? "赞成" : "反对"}票已封存 · {g.submitted.length}/{g.capacity}
                </p>
              ) : (
                <div className="av-ballots">
                  <button
                    disabled={busy || (expected?.type === "vote" && expected.choice !== true)}
                    className={"av-ballot approve" + (expected?.choice === true ? hi("vote") : "")}
                    onClick={() => setConfirm({ type: "vote", choice: true })}
                  >
                    <Check />
                    赞成
                  </button>
                  <button
                    disabled={busy || (expected?.type === "vote" && expected.choice !== false)}
                    className={"av-ballot reject" + (expected?.choice === false ? hi("vote") : "")}
                    onClick={() => setConfirm({ type: "vote", choice: false })}
                  >
                    <X />
                    反对
                  </button>
                </div>
              )}
            </>
          )}
          {g.phase === "vote-result" && (
            <div className="av-reveal" key={g.history.length}>
              <h3>{g.history.at(-1)!.approved ? "队伍通过" : "队伍被否决"}</h3>
              <div className="av-votes">
                {g.history.at(-1)!.votes.map((yes, i) => (
                  <span
                    key={i}
                    className={yes ? "approve" : "reject"}
                    style={{ animationDelay: i * 0.07 + "s" }}
                  >
                    {yes ? <Check size={18} /> : <X size={18} />} {g.players[i].name}
                  </span>
                ))}
              </div>
              {mine && (
                <button
                  className={"primary" + hi("continue")}
                  disabled={busy}
                  onClick={() => send({ type: "continue" })}
                >
                  确认结果，继续
                </button>
              )}
            </div>
          )}
          {g.phase === "quest" && (
            <>
              {!g.team.includes(g.self) ? (
                <p>
                  等待 {names(g.team)} 封存任务牌（{g.submitted.length}/{g.team.length}）。
                </p>
              ) : submitted ? (
                <p className="av-sealed">
                  <Lock />
                  任务牌已封存，等待队友（{g.submitted.length}/{g.team.length}）。
                </p>
              ) : (
                <>
                  <p>
                    {threshold(g.capacity, quest) === 2
                      ? "本次至少两张失败才会失败。"
                      : "本次一张失败就会失败。"}
                  </p>
                  <div className="av-ballots">
                    <button
                      className={
                        "av-ballot approve" + (expected?.choice === true ? hi("quest") : "")
                      }
                      disabled={busy || (expected?.type === "quest" && expected.choice !== true)}
                      onClick={() => setConfirm({ type: "quest", choice: true })}
                    >
                      <Shield />
                      任务成功
                    </button>
                    <button
                      className={
                        "av-ballot reject" + (expected?.choice === false ? hi("quest") : "")
                      }
                      disabled={
                        busy ||
                        !ROLES[g.role!].evil ||
                        (expected?.type === "quest" && expected.choice !== false)
                      }
                      onClick={() => setConfirm({ type: "quest", choice: false })}
                    >
                      <Swords />
                      任务失败
                      <small>
                        {!ROLES[g.role!].evil ? "正义阵营不可使用" : "可以选择破坏任务"}
                      </small>
                    </button>
                  </div>
                </>
              )}
            </>
          )}
          {["quest-result", "assassinate", "finished"].includes(g.phase) && g.quests.length > 0 && (
            <div className="av-reveal">
              <h3>
                第 {g.quests.length} 次任务：{g.quests.at(-1)!.success ? "成功" : "失败"}
              </h3>
              <div className="av-result-cards">
                {Array.from({ length: g.quests.at(-1)!.team.length }, (_, i) => {
                  const failed = i < g.quests.at(-1)!.fails;
                  return (
                    <span
                      key={i}
                      className={failed ? "failure" : "success"}
                      style={{ animationDelay: i * 0.13 + "s" }}
                    >
                      {failed ? <Swords /> : <Shield />}
                      {failed ? "失败" : "成功"}
                    </span>
                  );
                })}
              </div>
              <p>仅按牌面汇总展示，与座位和提交顺序无关。</p>
              {g.phase === "quest-result" && mine && (
                <button
                  className={"primary" + hi("continue")}
                  disabled={busy}
                  onClick={() => send({ type: "continue" })}
                >
                  确认结果，继续
                </button>
              )}
            </div>
          )}
          {g.phase === "assassinate" &&
            (g.self === g.assassin ? (
              <>
                <p>点击一位玩家，再确认最终指认。</p>
                <button
                  className={"av-danger" + hi("assassinate")}
                  disabled={busy || target === null || target === g.self}
                  onClick={() => setConfirm({ type: "assassinate", target: target! })}
                >
                  指认{target === null ? "梅林" : g.players[target].name}
                </button>
              </>
            ) : (
              <p>等待刺客最终指认。请继续保护自己的身份。</p>
            ))}
          {g.phase === "finished" && (
            <>
              <p className="av-ending">
                {g.reason}
                {g.target !== null && ` 指认对象：${g.players[g.target].name}。`}
              </p>
              {g.players[g.self].id === g.host && (
                <button
                  className="primary"
                  disabled={busy || !!expected}
                  onClick={() => send({ type: "rematch" })}
                >
                  再开一局
                </button>
              )}
            </>
          )}
        </section>
      </section>
      <aside className="av-history">
        <h3>
          <ScrollText size={20} />
          公开记录
        </h3>
        <p>任务牌不对应个人；表决票型公开。</p>
        {!g.history.length && (
          <div className="av-empty">
            {beforeTeam
              ? "正在选队前讨论，尚未提名队伍。"
              : g.phase === "discussion"
                ? "当前队伍正在讨论，尚无表决记录。"
                : "第一支队伍还未提交。"}
          </div>
        )}
        {[...g.history].reverse().map((r, i) => (
          <details key={g.history.length - i} open={i === 0}>
            <summary>
              任务 {r.quest + 1} · {r.approved ? "通过" : "否决"} · 队长 {g.players[r.leader].name}
            </summary>
            <p>队员：{names(r.team)}</p>
            <div className="av-history-votes">
              {r.votes.map((v, j) => (
                <span key={j} className={v ? "approve" : "reject"}>
                  {g.players[j].name}：{v ? "赞成" : "反对"}
                </span>
              ))}
            </div>
            {g.quests[r.quest] && r.approved && (
              <p>
                结果：{g.quests[r.quest].fails} 张失败 ·{" "}
                {g.quests[r.quest].success ? "任务成功" : "任务失败"}
              </p>
            )}
          </details>
        ))}
      </aside>
      <Modal
        open={identity}
        onClose={() => setIdentity(false)}
        title="你的身份 · 仅自己可见"
        description="不要向其他玩家展示此页面。"
        className="av-private-dialog"
      >
        {g.role && <RoleCard role={g.role} />}
        <h3>
          {g.role === "percival"
            ? "梅林 / 莫甘娜候选"
            : g.role === "merlin"
              ? "你知道的邪恶玩家"
              : g.role && ROLES[g.role].evil
                ? "你认识的邪恶同伴"
                : "你的额外信息"}
        </h3>
        <p>{g.known.length ? names(g.known) : "没有额外名单。请通过讨论与公开记录判断。"}</p>
        {g.role === "percival" && g.known.length === 2 && (
          <p>两人的顺序是座位顺序，不代表谁是梅林。</p>
        )}
        {g.phase === "reveal" && !g.ack.includes(g.self) && (
          <button
            className={"primary" + hi("ack")}
            disabled={busy}
            onClick={async () => {
              if (await send({ type: "ack" })) setIdentity(false);
            }}
          >
            记住了，确认身份
          </button>
        )}
      </Modal>
      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="确认封存"
        description="提交后不能更改。"
      >
        {confirm && (
          <>
            <p>
              {confirm.type === "propose"
                ? `提交队伍：${names(confirm.team!)}`
                : confirm.type === "assassinate"
                  ? `最终指认 ${g.players[confirm.target!].name} 为梅林。`
                  : confirm.type === "vote"
                    ? `封存${confirm.choice ? "赞成" : "反对"}票。`
                    : `封存一张${confirm.choice ? "成功" : "失败"}任务牌。`}
            </p>
            <button
              className={"primary" + (expected ? " guide-emphasis" : "")}
              disabled={busy}
              onClick={async () => {
                if (await send(confirm)) setConfirm(null);
              }}
            >
              确认提交
            </button>
            <button className="secondary" onClick={() => setConfirm(null)}>
              返回修改
            </button>
          </>
        )}
      </Modal>
    </div>
  );
}
