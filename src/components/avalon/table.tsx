"use client";
import { withBase } from "@/lib/base-path";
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
  Copy,
  LogOut,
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
import { Modal } from "../shared/modal";
import { UiButton } from "../shared/ui-button";
import { CountdownSeconds } from "../countdown-seconds";
import { avalon } from "@/lib/avalon/messages";
import { useT } from "@/lib/i18n/react";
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
export function RoleCard({ role }: { role: Role }) {
  const r = ROLES[role],
    Icon = ICON[role],
    t = useT(avalon),
    name = t(`avalon.role.${role}`);
  return (
    <article
      className={"av-role av-identity-card " + (r.evil ? "evil" : "good")}
      aria-label={t("avalon.card.label", { role: name })}
    >
      <div className="av-role-art">
        <img
          src={withBase("/avalon-roles/") + role + "-v2.webp"}
          alt={t("avalon.card.art", { role: name })}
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
        <small>{r.evil ? t("avalon.side.evil") : t("avalon.side.good")}</small>
        <h3>{name}</h3>
        <p>{t(`avalon.role.${role}.text`)}</p>
      </div>
    </article>
  );
}
const REASONS = [
  "avalon.reason.fiveRejects",
  "avalon.reason.threeFails",
  "avalon.reason.merlinFound",
  "avalon.reason.merlinSurvived",
] as const;
// Rules chapters; the last one shows every role card.
const CHAPTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export function Manual({ open, close }: { open: boolean; close: () => void }) {
  const [index, setIndex] = useState(0),
    t = useT(avalon),
    title = (n: (typeof CHAPTERS)[number]) => t(`avalon.manual.${n}.title`);
  return (
    <Modal
      open={open}
      onClose={close}
      title={t("avalon.manual.title")}
      description={t("avalon.manual.subtitle")}
      wide
      className="av-manual"
    >
      <div className="av-manual-layout">
        <label className="av-manual-chapter">
          {t("avalon.manual.chapter")}
          <select value={index} onChange={(e) => setIndex(+e.target.value)}>
            {CHAPTERS.map((c, i) => (
              <option key={c} value={i}>
                {String(i + 1).padStart(2, "0")} {title(c)}
              </option>
            ))}
          </select>
        </label>
        <nav aria-label={t("avalon.manual.chapter")}>
          {CHAPTERS.map((c, i) => (
            <button key={c} className={index === i ? "selected" : ""} onClick={() => setIndex(i)}>
              {String(i + 1).padStart(2, "0")} {title(c)}
            </button>
          ))}
        </nav>
        <article key={index}>
          <h2>{title(CHAPTERS[index])}</h2>
          {index === 7 ? (
            <div className="av-role-catalog">
              {(Object.keys(ROLES) as Role[]).map((r) => (
                <RoleCard key={r} role={r} />
              ))}
            </div>
          ) : (
            <p>
              {t(`avalon.manual.${CHAPTERS[index] as Exclude<(typeof CHAPTERS)[number], 8>}.text`)}
            </p>
          )}
          {index === 0 && (
            <table>
              <caption>{t("avalon.manual.caption")}</caption>
              <thead>
                <tr>
                  <th>{t("avalon.manual.players")}</th>
                  <th>{t("avalon.manual.sides")}</th>
                  <th>{t("avalon.manual.sizes")}</th>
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
            {t("avalon.manual.source")}
            <a
              href="https://indieboardsandcards.com/our-games/the-resistance-avalon/"
              target="_blank"
              rel="noreferrer"
            >
              {t("avalon.manual.sourceLink")}
            </a>
            {t("avalon.manual.sourceAfter")}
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
  fit,
  onCopy,
  onLeave,
}: {
  g: View;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  expected?: Action;
  /** A live room fills the window; the tutorial, with its lesson above, scrolls. */
  fit?: boolean;
  /** Copy the invite and leave the table; a tutorial has neither. */
  onCopy?: () => void;
  onLeave?: () => void;
}) {
  const [identity, setIdentity] = useState(false),
    [team, setTeam] = useState<number[]>([]),
    [confirm, setConfirm] = useState<Action | null>(null),
    [target, setTarget] = useState<number | null>(null),
    t = useT(avalon);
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
  const beforeTeam = g.phase === "team-discussion",
    speaking = beforeTeam || g.phase === "discussion";
  const speaker = g.speech?.order[g.speech.index] ?? null,
    nextSpeaker = g.speech?.order[(g.speech.index ?? 0) + 1] ?? null;
  const mine = g.self === g.leader,
    submitted = g.submitted.includes(g.self),
    quest = g.quests.length,
    need = SIZES[g.capacity][Math.min(quest, 4)],
    hi = (type: string) => (expected?.type === type ? " guide-emphasis" : ""),
    names = (ids: number[]) => ids.map((i) => g.players[i].name).join(t("avalon.list.sep")),
    // Games that ended before message keys existed store only the Chinese text.
    reasonKey = g.reasonKey ?? REASONS.find((k) => avalon.zh[k] === g.reason),
    reason = reasonKey ? t(reasonKey) : g.reason;
  const hint =
    g.phase === "reveal"
      ? t("avalon.hint.reveal")
      : g.phase === "team"
        ? t("avalon.hint.team", { leader: g.players[g.leader].name, n: need })
        : speaking && speaker !== null
          ? t("avalon.hint.speaking", { name: g.players[speaker].name })
          : g.phase === "vote"
            ? t("avalon.hint.vote")
            : g.phase === "quest"
              ? t("avalon.hint.quest")
              : g.phase === "assassinate"
                ? t("avalon.hint.assassinate")
                : g.phase === "finished"
                  ? reason
                  : t("avalon.hint.result");
  const finished = g.phase === "finished",
    onTeam = g.team.includes(g.self),
    lastVote = g.history.at(-1),
    lastQuest = g.quests.at(-1);
  // One line beside the buttons: what you are waiting for, or what the choice means.
  const note =
    g.phase === "reveal" ? (
      g.ack.includes(g.self) && (
        <>
          <Lock />
          {t("avalon.reveal.waiting")}
        </>
      )
    ) : g.phase === "team" ? (
      <>
        {t("avalon.team.needBefore")}
        <b>{t("avalon.team.needCount", { n: need })}</b>
        {mine ? t("avalon.team.selected", { n: team.length }) : t("avalon.team.waiting")}
        {t("avalon.team.needAfter")}
      </>
    ) : speaking && speaker !== null ? (
      speaker !== g.self && t("avalon.speech.waitFor", { name: g.players[speaker].name })
    ) : g.phase === "vote" ? (
      <>
        <span>{t("avalon.vote.team", { names: names(g.team) })}</span>
        {submitted && (
          <span>
            <Lock />
            {t(g.ownChoice ? "avalon.vote.sealedApprove" : "avalon.vote.sealedReject", {
              n: g.submitted.length,
              total: g.capacity,
            })}
          </span>
        )}
      </>
    ) : g.phase === "quest" ? (
      !onTeam ? (
        t("avalon.quest.waitTeam", {
          names: names(g.team),
          n: g.submitted.length,
          total: g.team.length,
        })
      ) : submitted ? (
        <>
          <Lock />
          {t("avalon.quest.sealed", { n: g.submitted.length, total: g.team.length })}
        </>
      ) : threshold(g.capacity, quest) === 2 ? (
        t("avalon.quest.twoFails")
      ) : (
        t("avalon.quest.oneFail")
      )
    ) : g.phase === "assassinate" ? (
      t(g.self === g.assassin ? "avalon.assassin.pick" : "avalon.assassin.wait")
    ) : null;
  const go = (type: "continue" | "end-speech", label: string, arrow = false) => (
    <UiButton
      kind="primary"
      size="prominent"
      className={hi(type).trim() || undefined}
      disabled={busy}
      onClick={() => send({ type })}
    >
      {label}
      {arrow && <ArrowRight size={18} />}
    </UiButton>
  );
  const ballot = (type: "vote" | "quest", choice: boolean, blocked = false) => (
    <button
      className={
        "av-ballot " +
        (choice ? "approve" : "reject") +
        (expected?.choice === choice ? hi(type) : "")
      }
      disabled={busy || blocked || (expected?.type === type && expected.choice !== choice)}
      onClick={() => setConfirm({ type, choice })}
    >
      {type === "vote" ? choice ? <Check /> : <X /> : choice ? <Shield /> : <Swords />}
      <span>
        {t(
          type === "vote"
            ? choice
              ? "avalon.vote.approve"
              : "avalon.vote.reject"
            : choice
              ? "avalon.quest.playSuccess"
              : "avalon.quest.playFail",
        )}
        {type === "quest" && !choice && (
          <small>
            {!ROLES[g.role!].evil ? t("avalon.quest.goodCannot") : t("avalon.quest.evilCan")}
          </small>
        )}
      </span>
    </button>
  );
  const heading = (
    <div>
      <small>
        {t("avalon.status.quest", {
          n: Math.min(
            quest + (["quest-result", "assassinate", "finished"].includes(g.phase) ? 0 : 1),
            5,
          ),
          phase: t(`avalon.phase.${g.phase}`),
        })}
      </small>
      <h2>
        {finished
          ? g.winner === "good"
            ? t("avalon.title.goodWins")
            : t("avalon.title.evilWins")
          : g.phase === "assassinate"
            ? t("avalon.title.merlin")
            : t("avalon.title.council")}
      </h2>
    </div>
  );
  return (
    <div className="ui-table av-table" data-fit={(fit && !finished) || undefined}>
      {/* The same heading opens the table while it is played and the result once it is over. */}
      {finished ? (
        <section className="av-result">
          <div className="av-status">
            {heading}
            <p className="av-ending">
              {reason}
              {g.target !== null && t("avalon.finished.target", { name: g.players[g.target].name })}
            </p>
          </div>
          {g.players[g.self].id === g.host && (
            <UiButton
              kind="primary"
              size="prominent"
              disabled={busy || !!expected}
              onClick={() => send({ type: "rematch" })}
            >
              {t("avalon.finished.rematch")}
            </UiButton>
          )}
        </section>
      ) : (
        <header className="ui-table-status av-status">
          {heading}
          <p className="av-hint" role="status">
            {hint}
          </p>
        </header>
      )}
      <div className="ui-table-stage av-stage">
        <div className="av-quests" aria-label={t("avalon.quests.label")}>
          {SIZES[g.capacity].map((size, i) => {
            const q = g.quests[i];
            return (
              <div
                key={i}
                className={q ? (q.success ? "success" : "failure") : i === quest ? "current" : ""}
              >
                <span>{i + 1}</span>
                <strong>
                  {q
                    ? q.success
                      ? t("avalon.card.success")
                      : t("avalon.card.fail")
                    : t("avalon.quests.size", { n: size })}
                </strong>
                <small>
                  {q
                    ? t("avalon.quests.fails", { count: q.fails })
                    : threshold(g.capacity, i) === 2
                      ? t("avalon.quests.needTwo")
                      : t("avalon.quests.needOne")}
                </small>
              </div>
            );
          })}
        </div>
        <div className="av-rejects">
          <span>{t("avalon.rejects.label")}</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <i key={n} className={g.rejects >= n ? "filled" : ""}>
              {n}
            </i>
          ))}
          <small>{t("avalon.rejects.fifth")}</small>
        </div>
        <div className="av-seats" aria-label={t("avalon.seats.label")}>
          <div className="av-table-mark" aria-hidden="true">
            <span />
            <Shield size={19} />
            <span>{t("avalon.seats.mark")}</span>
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
                {i === g.self && p.name !== t("avalon.you") ? t("avalon.seat.you") : ""}
              </strong>
              <small>
                {speaking && speaker === i
                  ? t("avalon.seat.speaking")
                  : g.revealed
                    ? t(`avalon.role.${g.revealed[i]}`)
                    : g.phase === "reveal"
                      ? g.ack.includes(i)
                        ? t("avalon.seat.confirmed")
                        : t("avalon.seat.checking")
                      : g.submitted.includes(i)
                        ? t("avalon.seat.sealed")
                        : g.team.includes(i)
                          ? t("avalon.seat.onTeam")
                          : g.leader === i
                            ? t("avalon.seat.leader")
                            : t("avalon.seat.member")}
              </small>
            </button>
          ))}
        </div>
      </div>
      <div className="ui-table-bottom">
        <div className="ui-table-context">
          {g.phase === "team" && !g.orderedDiscussion && g.discussionSeconds > 0 && (
            <div className="av-countdown" role="timer">
              {t("avalon.count.discussion")}
              <CountdownSeconds
                key={g.discussionStarted + g.discussionSeconds * 1000}
                deadline={g.discussionStarted + g.discussionSeconds * 1000}
              />
              {t("avalon.count.unit")}
              <small>{t("avalon.count.noAction")}</small>
            </div>
          )}
          {speaking && g.speech && speaker !== null && (
            <section className="av-speech" aria-label={t("avalon.speech.label")}>
              <div className="av-speech-current" role="status" aria-live="polite">
                <span className="av-speech-token">
                  <Mic size={24} />
                </span>
                <div>
                  <small>
                    {t("avalon.speech.position", { n: g.speech.index + 1, total: g.capacity })}
                    {speaker === g.self ? t("avalon.speech.yourTurn") : t("avalon.speech.current")}
                  </small>
                  <h3>{t("avalon.speech.title", { name: g.players[speaker].name })}</h3>
                </div>
              </div>
              <p>
                {beforeTeam
                  ? t("avalon.speech.beforeTeam")
                  : t("avalon.speech.afterTeam", { names: names(g.team) })}
              </p>
              <ol className="av-speech-order" aria-label={t("avalon.speech.order")}>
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
                      {i < g.speech!.index
                        ? t("avalon.speech.done")
                        : i === g.speech!.index
                          ? t("avalon.speech.now")
                          : t("avalon.speech.waiting")}
                    </small>
                  </li>
                ))}
              </ol>
              {g.discussionSeconds > 0 && (
                <div className="av-countdown" role="timer">
                  {t("avalon.count.speech")}
                  <CountdownSeconds
                    key={g.discussionStarted + g.discussionSeconds * 1000}
                    deadline={g.discussionStarted + g.discussionSeconds * 1000}
                  />
                  {t("avalon.count.unit")}
                  <small>{t("avalon.count.reminder")}</small>
                </div>
              )}
              <p className="av-fine">
                {nextSpeaker === null
                  ? beforeTeam
                    ? t("avalon.speech.lastBeforeTeam")
                    : t("avalon.speech.lastAfterTeam")
                  : t("avalon.speech.next", { name: g.players[nextSpeaker].name })}
                {t("avalon.speech.voice")}
              </p>
            </section>
          )}
          {g.phase === "vote-result" && lastVote && (
            <div className="av-reveal" key={g.history.length}>
              <h3>
                {g.history.at(-1)!.approved
                  ? t("avalon.result.approved")
                  : t("avalon.result.rejected")}
              </h3>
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
            </div>
          )}
          {["quest-result", "assassinate", "finished"].includes(g.phase) && lastQuest && (
            <div className="av-reveal">
              <h3>
                {t(
                  g.quests.at(-1)!.success
                    ? "avalon.quest.resultSuccess"
                    : "avalon.quest.resultFail",
                  {
                    n: g.quests.length,
                  },
                )}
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
                      {failed ? t("avalon.card.fail") : t("avalon.card.success")}
                    </span>
                  );
                })}
              </div>
              <p>{t("avalon.quest.tally")}</p>
            </div>
          )}
        </div>
        <section className="ui-table-dock av-dock" aria-label={t("avalon.actions.label")}>
          <UiButton className="av-private" onClick={() => setIdentity(true)}>
            <Eye size={18} />
            {t("avalon.private.button")}
          </UiButton>
          {note && <p className="av-dock-note">{note}</p>}
          <div className="av-dock-turn">
            {g.phase === "reveal" && !g.ack.includes(g.self) && (
              <UiButton
                kind="primary"
                size="prominent"
                className={hi("ack").trim() || undefined}
                disabled={busy}
                onClick={() => setIdentity(true)}
              >
                {t("avalon.reveal.check")}
              </UiButton>
            )}
            {g.phase === "team" && mine && (
              <UiButton
                kind="primary"
                size="prominent"
                className={hi("propose").trim() || undefined}
                disabled={busy || team.length !== need}
                onClick={() => setConfirm({ type: "propose", team })}
              >
                {g.discussionBeforeTeam
                  ? t("avalon.team.proposeVote")
                  : g.orderedDiscussion
                    ? t("avalon.team.proposeDiscuss")
                    : t("avalon.team.submit")}
              </UiButton>
            )}
            {speaking && speaker === g.self && go("end-speech", t("avalon.speech.end"), true)}
            {g.phase === "vote" && !submitted && (
              <>
                {ballot("vote", true)}
                {ballot("vote", false)}
              </>
            )}
            {g.phase === "quest" && onTeam && !submitted && (
              <>
                {ballot("quest", true)}
                {ballot("quest", false, !ROLES[g.role!].evil)}
              </>
            )}
            {["vote-result", "quest-result"].includes(g.phase) &&
              mine &&
              go("continue", t("avalon.result.continue"))}
            {g.phase === "assassinate" && g.self === g.assassin && (
              <UiButton
                kind="danger"
                size="prominent"
                className={hi("assassinate").trim() || undefined}
                disabled={busy || target === null || target === g.self}
                onClick={() => setConfirm({ type: "assassinate", target: target! })}
              >
                {target === null
                  ? t("avalon.assassin.accuseNone")
                  : t("avalon.assassin.accuse", { name: g.players[target].name })}
              </UiButton>
            )}
          </div>
        </section>
      </div>
      <aside className="ui-table-side av-history">
        {(onCopy || onLeave) && (
          <div className="av-roomline">
            {onCopy && (
              <UiButton kind="quiet" size="compact" onClick={onCopy}>
                <Copy size={16} />
                {t("avalon.room.copy", { code: g.code })}
              </UiButton>
            )}
            {onLeave && (
              <UiButton kind="quiet" size="compact" disabled={busy} onClick={onLeave}>
                <LogOut size={16} />
                {t("avalon.leave.table")}
              </UiButton>
            )}
          </div>
        )}
        <h3>
          <ScrollText size={20} />
          {t("avalon.history.title")}
        </h3>
        <p>{t("avalon.history.note")}</p>
        {!g.history.length && (
          <div className="av-empty">
            {beforeTeam
              ? t("avalon.history.emptyBeforeTeam")
              : g.phase === "discussion"
                ? t("avalon.history.emptyDiscussion")
                : t("avalon.history.empty")}
          </div>
        )}
        {[...g.history].reverse().map((r, i) => (
          <details key={g.history.length - i} open={i === 0}>
            <summary>
              {t(r.approved ? "avalon.history.approved" : "avalon.history.rejected", {
                n: r.quest + 1,
                leader: g.players[r.leader].name,
              })}
            </summary>
            <p>{t("avalon.history.team", { names: names(r.team) })}</p>
            <div className="av-history-votes">
              {r.votes.map((v, j) => (
                <span key={j} className={v ? "approve" : "reject"}>
                  {t(v ? "avalon.history.voteApprove" : "avalon.history.voteReject", {
                    name: g.players[j].name,
                  })}
                </span>
              ))}
            </div>
            {g.quests[r.quest] && r.approved && (
              <p>
                {t(
                  g.quests[r.quest].success
                    ? "avalon.history.resultSuccess"
                    : "avalon.history.resultFail",
                  { count: g.quests[r.quest].fails },
                )}
              </p>
            )}
          </details>
        ))}
      </aside>
      <Modal
        open={identity}
        onClose={() => setIdentity(false)}
        title={t("avalon.identity.title")}
        description={t("avalon.identity.description")}
        className="av-private-dialog"
      >
        {g.role && <RoleCard role={g.role} />}
        <h3>
          {g.role === "percival"
            ? t("avalon.identity.percival")
            : g.role === "merlin"
              ? t("avalon.identity.merlin")
              : g.role && ROLES[g.role].evil
                ? t("avalon.identity.evil")
                : t("avalon.identity.extra")}
        </h3>
        <p>{g.known.length ? names(g.known) : t("avalon.identity.none")}</p>
        {g.role === "percival" && g.known.length === 2 && <p>{t("avalon.identity.order")}</p>}
        {g.phase === "reveal" && !g.ack.includes(g.self) && (
          <button
            className={"primary" + hi("ack")}
            disabled={busy}
            onClick={async () => {
              if (await send({ type: "ack" })) setIdentity(false);
            }}
          >
            {t("avalon.identity.ack")}
          </button>
        )}
      </Modal>
      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={t("avalon.confirm.title")}
        description={t("avalon.confirm.description")}
      >
        {confirm && (
          <>
            <p>
              {confirm.type === "propose"
                ? t("avalon.confirm.team", { names: names(confirm.team!) })
                : confirm.type === "assassinate"
                  ? t("avalon.confirm.assassinate", { name: g.players[confirm.target!].name })
                  : confirm.type === "vote"
                    ? t(confirm.choice ? "avalon.confirm.voteApprove" : "avalon.confirm.voteReject")
                    : t(
                        confirm.choice ? "avalon.confirm.questSuccess" : "avalon.confirm.questFail",
                      )}
            </p>
            <button
              className={"primary" + (expected ? " guide-emphasis" : "")}
              disabled={busy}
              onClick={async () => {
                if (await send(confirm)) setConfirm(null);
              }}
            >
              {t("avalon.confirm.submit")}
            </button>
            <button className="secondary" onClick={() => setConfirm(null)}>
              {t("avalon.confirm.back")}
            </button>
          </>
        )}
      </Modal>
    </div>
  );
}
