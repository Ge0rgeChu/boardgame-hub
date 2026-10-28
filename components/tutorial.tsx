"use client";
import {
  buildSeaLesson,
  SEA_LESSONS,
  seaLessonSaveKey,
  type SeaLesson,
} from "@/lib/seafarers-tutorial";
import { useState, useEffect, useRef } from "react";
import { ArrowRight, ArrowLeft, BookOpen, Check, Compass, Flag, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Progress } from "./ui/progress";
import { projectGame, type Game, type Action, type GameView } from "@/lib/game";
import {
  buildTutorialGuide,
  guideMove,
  applyGuideAction,
  type GuideScene,
  type GuideMove,
} from "@/lib/tutorial-guide";
import GameTable from "./game-table";
import { buildPairedTutorialGuide } from "@/lib/paired-guide";
import { rollPresentationMs } from "@/lib/harvest-motion";

type Session = { game: Game; index: number; at: number; done: boolean; table: number };
function taskFor(scene: GuideScene, move: GuideMove | undefined, g: Game) {
  if (g.sea) {
    if (!move) return scene.task;
    if (move.actor !== 0) return `${g.players[move.actor].name}正在行动，观察棋盘与资源变化。`;
    if (move.action.type === "roll") return "点击「掷骰子」，观察两颗骰子与资源结算。";
    if (move.action.type === "end") return "点击「结束回合」，让朋友继续行动。";
    if (move.action.type === "ship") return "选择「船」，点红圈里的边，查看预览并确认建造。";
    if (move.action.type === "road") return "选择「道路」，点红圈里的边，查看预览并确认建造。";
    return scene.task;
  }
  if (g.capacity > 4)
    return move && move.actor !== 0
      ? `${g.players[move.actor].name}正在行动。${scene.task}`
      : scene.task;
  if (!move) return scene.task;
  if (move.actor !== 0)
    return `${g.players[move.actor].name}正在行动，留意棋盘、手牌数量和对局记录。`;
  switch (move.action.type) {
    case "settlement":
      return g.phase === "setup-settlement"
        ? "所有合法交点都已显示。这次请点击红圈里的交点，查看预览，再点击「确认建造」。"
        : "先点击下方「村庄」，再点击棋盘上红圈中的交点，查看预览并确认建造。";
    case "road":
      return g.phase === "setup-road"
        ? "相邻道路都已显示，请点击红圈里的那一条，查看预览并确认建造。"
        : "先点击下方「道路」，再点击红圈中的边，查看费用，再确认建造。";
    case "city":
      return "先点击下方「城市」，再点击红圈里的村庄，查看预览，再确认建造。";
    case "roll":
      return "点击棋桌右上方的「掷骰子」，观察骰点和所有玩家的收获。";
    case "end":
      return "点击棋桌右上方的「结束回合」，朋友们会接着行动。";
    case "accept":
      return "在「桌上报价」找到海风的报价，点击红圈标出的「接受交易」。";
    case "offer":
      return "点击「交易」→「与朋友交易」：付出 1 木材，想要 1 砖块，再发送报价。";
    case "bank":
      return "点击「交易」→「银行与港口」：付出木材、获得矿石，确认 2:1 兑换。";
    case "development":
      return "点击下方建造栏的「发展卡」购买，再查看新卡、收入手牌。";
    case "play-dev":
      return "打开资源右侧的「发展卡」手牌，选择旧骑士，再确认使用。";
    case "robber":
      return "所有可移动地块都已显示。这次点击红圈中的地块，移动强盗。";
    case "steal":
      return "在棋盘下方选择「海风」，随机拿走他的一张资源。";
    case "discard":
      return "在弃牌窗口自由选择合计 4 张资源，再确认弃牌。海风随后也会弃牌。";
    default:
      return scene.task;
  }
}
function friendSays(move: GuideMove, g: Game) {
  const a = move.action.type;
  if (a === "settlement") return "我把村庄放在这里，争取多收几种资源。";
  if (a === "road")
    return g.phase === "setup-road"
      ? "接上一条路，准备往岛上走。"
      : "用一张木材和砖块，把我的路再延长一段。";
  if (a === "development") return "我买一张发展卡。先保密，下个回合再考虑使用。";
  if (a === "accept") return "一木材换一砖块，可以，成交！";
  if (a === "discard") return "我也超过七张了，选好四张归还银行。";
  if (a === "end") return "我的回合结束，换下一位。";
  return "";
}
export default function Tutorial({
  onExit,
  variant = "base",
  onAudioState,
  seaLesson = "basics",
  onLessonMenu,
  onComplete,
  completionLabel = "邀请朋友开局",
}: {
  onExit: () => void;
  variant?: "base" | "paired" | "sea";
  onAudioState?: (g: GameView | null, blocked?: boolean) => void;
  seaLesson?: SeaLesson;
  onLessonMenu?: () => void;
  onComplete?: () => void;
  completionLabel?: string;
}) {
  const SAVE_KEY =
    variant === "sea"
      ? seaLessonSaveKey(seaLesson)
      : variant === "paired"
        ? "isle-paired-guide-v1"
        : "isle-guided-voyage-v3";
  const [scenes] = useState(
    variant === "sea"
      ? () => buildSeaLesson(seaLesson)
      : variant === "paired"
        ? buildPairedTutorialGuide
        : buildTutorialGuide,
  );
  const [session, setSession] = useState<Session>(() => ({
    game: structuredClone(scenes[0].game),
    index: 0,
    at: 0,
    done: false,
    table: 0,
  }));
  const [cooldown, setCooldown] = useState(0),
    [resume, setResume] = useState<number | null>(null),
    [error, setError] = useState("");
  const live = useRef(session),
    lock = useRef(false),
    root = useRef<HTMLElement>(null),
    title = useRef<HTMLHeadingElement>(null);
  const { game, index, at, done, table } = session,
    scene = scenes[index],
    move = done ? undefined : scene.moves[at];
  const busy = cooldown > 0 || (!!move && move.actor !== 0);
  const task = taskFor(scene, move, game),
    chapters = [...new Set(scenes.map((s) => s.chapter))];
  const g = { ...projectGame(game, game.players[0].id), code: `GUIDE-${table}` };
  function update(next: Session) {
    live.current = next;
    setSession(next);
  }
  function save(i: number) {
    try {
      localStorage.setItem(
        SAVE_KEY,
        variant === "sea" ? JSON.stringify({ step: i, total: scenes.length }) : String(i),
      );
    } catch {}
  }
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      const saved = variant === "sea" ? JSON.parse(raw ?? "null")?.step : Number(raw);
      if (Number.isInteger(saved) && saved > 0 && saved < scenes.length - 1) setResume(saved);
    } catch {}
  }, [scenes.length]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => {
      lock.current = false;
      setCooldown(0);
    }, cooldown);
    return () => clearTimeout(timer);
  }, [cooldown, table]);
  function enter(i: number, continuous = false) {
    if (!scenes[i]) return;
    const reset = !continuous || !!scenes[i].preparation;
    update({
      game: reset ? structuredClone(scenes[i].game) : live.current.game,
      index: i,
      at: 0,
      done: false,
      table: live.current.table + (reset ? 1 : 0),
    });
    lock.current = false;
    setCooldown(0);
    setError("");
    setResume(null);
    save(i);
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  }
  function commit(nextGame: Game, acted: GuideMove) {
    const state = live.current,
      finished = state.at + 1 === scenes[state.index].moves.length;
    // Forced dialogs and victory must never wait for a covered next-step button.
    const follow =
      finished &&
      (nextGame.phase === "discard" ||
        nextGame.phase === "gold-choice" ||
        nextGame.phase === "finished") &&
      state.index < scenes.length - 1 &&
      !scenes[state.index + 1].preparation;
    update({
      ...state,
      game: nextGame,
      index: state.index + (follow ? 1 : 0),
      at: follow ? 0 : state.at + 1,
      done: follow ? false : finished,
    });
    if (follow) save(state.index + 1);
    setError("");
    lock.current = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCooldown(
      acted.action.type === "roll"
        ? rollPresentationMs(
            nextGame.events?.findLast((e) => e.type === "roll")?.harvest ?? [],
            reduced,
          )
        : acted.actor === 0
          ? 350
          : 700,
    );
  }
  useEffect(() => {
    if (!move || move.actor === 0 || cooldown || done) return;
    const timer = setTimeout(() => {
      const state = live.current,
        current = scenes[state.index].moves[state.at];
      if (!current || current.actor === 0 || lock.current) return;
      try {
        let next = state.game;
        const text = friendSays(current, next);
        if (text) next = guideMove(next, { actor: current.actor, action: { type: "chat", text } });
        commit(guideMove(next, current), current);
      } catch (e) {
        setError(e instanceof Error ? e.message : "朋友的操作未完成，请重练本节。");
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [index, at, done, table, cooldown]);
  async function send(action: Action) {
    const state = live.current,
      expected = state.done ? undefined : scenes[state.index].moves[state.at];
    try {
      if (action.type === "chat") {
        let next = guideMove(state.game, { actor: 0, action });
        next = guideMove(next, {
          actor: 1,
          action: { type: "chat", text: "收到。先完成红圈标出的操作。" },
        });
        update({ ...state, game: next });
        return true;
      }
      if (lock.current) return false;
      const next = applyGuideAction(state.game, expected, action);
      commit(next, { ...expected!, action });
      return true;
    } catch (e) {
      const message = e instanceof Error ? e.message : "请先完成当前目标。";
      setError(message);
      toast(message, {
        description: state.done
          ? "本步已完成，点击教学栏的「下一步」。"
          : taskFor(scenes[state.index], expected, state.game),
        duration: 4200,
      });
      return false;
    }
  }
  function locate() {
    const target = root.current?.querySelector(".guide-emphasis:not(:disabled),.guide-board-ring");
    (target ?? root.current?.querySelector(".game-board-viewport"))?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "center",
    });
  }
  return (
    <section
      className="guided-voyage"
      ref={root}
      aria-label="正式棋桌引导教学"
      data-guide-step={index + 1}
      data-guide-move={at}
      data-guide-done={done}
      data-guide-busy={busy}
      data-sea-lesson={variant === "sea" ? seaLesson : undefined}
    >
      <div className="guide-topline">
        <span>
          <Compass size={17} />
          {variant === "paired"
            ? "扩展教学"
            : variant === "sea"
              ? SEA_LESSONS[seaLesson].title
              : "新手教学"}{" "}
          <small>
            {variant === "paired"
              ? "已会基础版 · 只学 5–6 人差异"
              : variant === "sea"
                ? seaLesson === "basics"
                  ? "已会基础版 · 认识航海新规则"
                  : "已会基础版 · 只练这一关"
                : "两位模拟朋友 · 实战棋桌"}
          </small>
        </span>
        {onLessonMenu && (
          <button className="text-button" onClick={onLessonMenu}>
            <ArrowLeft size={14} />
            选择其他场景
          </button>
        )}
        <button className="text-button" onClick={onExit}>
          保存并退出
          <ArrowRight size={14} />
        </button>
      </div>
      <nav className="guide-chapters" aria-label="教学章节">
        {chapters.map((chapter, i) => (
          <button
            key={chapter}
            aria-current={scene.chapter === chapter ? "step" : undefined}
            onClick={() => enter(scenes.findIndex((s) => s.chapter === chapter))}
          >
            <span>{String(i + 1).padStart(2, "0")}</span>
            {chapter.slice(3)}
          </button>
        ))}
      </nav>
      <div className={`guide-coach ${done ? "guide-complete" : ""}`}>
        <div className="guide-step-number">
          {String(index + 1).padStart(2, "0")}
          <small>/ {scenes.length}</small>
        </div>
        <div className="guide-coach-copy">
          <h1 ref={title} tabIndex={-1}>
            {scene.title}
          </h1>
          {variant === "sea" && <p className="guide-lesson-rule">{scene.body}</p>}
          <p role="status">
            {done ? (
              <>
                <Check size={15} />
                {scene.result}
              </>
            ) : (
              task
            )}
          </p>
        </div>
        <div className="guide-coach-action">
          {resume !== null && index === 0 && (
            <button className="secondary compact" onClick={() => enter(resume)}>
              继续第 {resume + 1} 步
            </button>
          )}
          {scene.mode === "welcome" ? (
            <button className="primary compact" onClick={() => enter(index + 1, true)}>
              开始练习
              <ArrowRight size={16} />
            </button>
          ) : scene.mode === "finish" ? (
            <button className="primary compact" onClick={onComplete ?? onExit}>
              {completionLabel}
              <Flag size={16} />
            </button>
          ) : done ? (
            <button
              className={`primary compact${cooldown === 0 ? " guide-emphasis" : ""}`}
              disabled={cooldown > 0}
              onClick={() => enter(index + 1, true)}
            >
              下一步
              <ArrowRight size={16} />
            </button>
          ) : busy ? (
            <span className="guide-watching">
              <i />
              观察棋桌变化…
            </span>
          ) : (
            <button className="guide-locate" onClick={locate}>
              <span />
              定位当前操作
            </button>
          )}
        </div>
        <Progress
          value={((index + (done || scene.mode === "finish" ? 1 : 0)) / scenes.length) * 100}
          className="guide-progress"
        />
      </div>
      <div className="guide-details-row">
        <details
          className="guide-explanation"
          open={variant !== "sea" && (scene.mode === "welcome" || scene.mode === "finish")}
        >
          <summary>
            <BookOpen size={14} />
            {variant === "sea" ? "补充说明" : "本步讲解与规则"}{" "}
            {scene.preparation && <small>含教学预设</small>}
          </summary>
          <div>
            {variant !== "sea" && <p>{scene.body}</p>}
            <p className="guide-tip">{scene.tip}</p>
            {scene.preparation && (
              <p className="guide-preparation">
                <Compass size={14} />
                {scene.preparation}
              </p>
            )}
          </div>
        </details>
        <div className="guide-navigation">
          <button className="text-button" disabled={index === 0} onClick={() => enter(index - 1)}>
            <ArrowLeft size={13} />
            上一步
          </button>
          <button className="text-button" onClick={() => enter(index)}>
            <RotateCcw size={13} />
            重练
          </button>
        </div>
      </div>
      {error && (
        <p className="guide-error" role="alert">
          {error}
        </p>
      )}
      <GameTable
        onAudioState={onAudioState}
        key={table}
        g={g}
        send={send}
        busy={busy}
        onHome={onExit}
        guide={{
          action: !busy && move?.actor === 0 ? move.action : undefined,
          instruction: done ? "本步已完成。先关闭弹窗，再在教学栏点击「下一步」。" : task,
        }}
      />
    </section>
  );
}
