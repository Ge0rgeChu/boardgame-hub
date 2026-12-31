"use client";
import {
  buildSeaLesson,
  seaLessonInfo,
  seaLessonSaveKey,
  type SeaLesson,
} from "@/lib/isle/seafarers-tutorial";
import { useState, useEffect, useRef } from "react";
import { ArrowRight, ArrowLeft, BookOpen, Check, Compass, Flag, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Progress } from "../ui/progress";
import { projectGame, type Game, type Action, type GameView } from "@/lib/isle/game";
import {
  buildTutorialGuide,
  guideMove,
  applyGuideAction,
  type GuideScene,
  type GuideMove,
} from "@/lib/isle/tutorial-guide";
import GameTable from "./game-table";
import { buildPairedTutorialGuide } from "@/lib/isle/paired-guide";
import { rollPresentationMs } from "@/lib/isle/harvest-motion";
import type { Lang } from "@/lib/i18n/core";
import { useErrorText, useLang, useT } from "@/lib/i18n/react";
import { isle } from "@/lib/isle/messages";
import { isleTutorial, tutorialText } from "@/lib/isle/tutorial";

type Session = { game: Game; index: number; at: number; done: boolean; table: number };
function taskFor(scene: GuideScene, move: GuideMove | undefined, g: Game, lang: Lang = "zh") {
  const T = (key: Parameters<typeof tutorialText>[1], params?: Record<string, string>) =>
    tutorialText(lang, key, params);
  if (g.sea) {
    if (!move) return scene.task;
    if (move.actor !== 0) return T("isle.tut.task.seaFriend", { name: g.players[move.actor].name });
    if (move.action.type === "roll") return T("isle.tut.task.seaRoll");
    if (move.action.type === "end") return T("isle.tut.task.seaEnd");
    if (move.action.type === "ship") return T("isle.tut.task.seaShip");
    if (move.action.type === "road") return T("isle.tut.task.seaRoad");
    return scene.task;
  }
  if (g.capacity > 4)
    return move && move.actor !== 0
      ? T("isle.tut.task.pairedFriend", { name: g.players[move.actor].name, task: scene.task })
      : scene.task;
  if (!move) return scene.task;
  if (move.actor !== 0) return T("isle.tut.task.friend", { name: g.players[move.actor].name });
  switch (move.action.type) {
    case "settlement":
      return T(
        g.phase === "setup-settlement"
          ? "isle.tut.task.setupSettlement"
          : "isle.tut.task.settlement",
      );
    case "road":
      return T(g.phase === "setup-road" ? "isle.tut.task.setupRoad" : "isle.tut.task.road");
    case "city":
      return T("isle.tut.task.city");
    case "roll":
      return T("isle.tut.task.roll");
    case "end":
      return T("isle.tut.task.end");
    case "accept":
      return T("isle.tut.task.accept");
    case "offer":
      return T("isle.tut.task.offer");
    case "bank":
      return T("isle.tut.task.bank");
    case "development":
      return T("isle.tut.task.development");
    case "play-dev":
      return T("isle.tut.task.playDev");
    case "robber":
      return T("isle.tut.task.robber");
    case "steal":
      return T("isle.tut.task.steal");
    case "discard":
      return T("isle.tut.task.discard");
    default:
      return scene.task;
  }
}
function friendSays(move: GuideMove, g: Game, lang: Lang = "zh") {
  const T = (key: Parameters<typeof tutorialText>[1]) => tutorialText(lang, key);
  const a = move.action.type;
  if (a === "settlement") return T("isle.tut.say.settlement");
  if (a === "road")
    return T(g.phase === "setup-road" ? "isle.tut.say.setupRoad" : "isle.tut.say.road");
  if (a === "development") return T("isle.tut.say.development");
  if (a === "accept") return T("isle.tut.say.accept");
  if (a === "discard") return T("isle.tut.say.discard");
  if (a === "end") return T("isle.tut.say.end");
  return "";
}
// Rule errors come from the engine (isle) or from the tutorial's own check.
const ERROR_BUNDLES = [isle, isleTutorial];
function buildScenes(variant: "base" | "paired" | "sea", seaLesson: SeaLesson, lang: Lang) {
  return variant === "sea"
    ? buildSeaLesson(seaLesson, lang)
    : variant === "paired"
      ? buildPairedTutorialGuide(lang)
      : buildTutorialGuide(lang);
}
export default function Tutorial({
  onExit,
  variant = "base",
  onAudioState,
  seaLesson = "basics",
  onLessonMenu,
  onComplete,
  completionLabel,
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
  const { lang } = useLang(),
    t = useT(isleTutorial),
    errorText = useErrorText(ERROR_BUNDLES);
  const [built, setBuilt] = useState<{ lang: Lang; scenes: GuideScene[]; restarted?: Session }>(
    () => ({ lang, scenes: buildScenes(variant, seaLesson, lang) }),
  );
  const scenes = built.scenes;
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
  if (built.lang !== lang) {
    // The players' names live in the game state, so a language switch rebuilds
    // the scenes and restarts the current step in the new language.
    const next = buildScenes(variant, seaLesson, lang),
      index = Math.min(session.index, next.length - 1),
      restarted = {
        game: structuredClone(next[index].game),
        index,
        at: 0,
        done: false,
        table: session.table + 1,
      };
    setBuilt({ lang, scenes: next, restarted });
    setSession(restarted);
    setCooldown(0);
    setError("");
  }
  useEffect(() => {
    // After a language switch the handlers continue from the restarted step.
    if (!built.restarted) return;
    live.current = built.restarted;
    lock.current = false;
  }, [built]);
  const { game, index, at, done, table } = session,
    scene = scenes[index],
    move = done ? undefined : scene.moves[at];
  const busy = cooldown > 0 || (!!move && move.actor !== 0);
  const task = taskFor(scene, move, game, lang),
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
        const text = friendSays(current, next, lang);
        if (text) next = guideMove(next, { actor: current.actor, action: { type: "chat", text } });
        commit(guideMove(next, current), current);
      } catch (e) {
        setError(errorText(e, t("isle.tut.ui.friendFailed")));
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
          action: { type: "chat", text: t("isle.tut.say.chatReply") },
        });
        update({ ...state, game: next });
        return true;
      }
      if (lock.current) return false;
      const next = applyGuideAction(state.game, expected, action);
      commit(next, { ...expected!, action });
      return true;
    } catch (e) {
      const message = errorText(e, t("isle.tut.ui.finishGoal"));
      setError(message);
      toast(message, {
        description: state.done
          ? t("isle.tut.ui.stepDoneToast")
          : taskFor(scenes[state.index], expected, state.game, lang),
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
      aria-label={t("isle.tut.ui.aria")}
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
            ? t("isle.tut.ui.paired")
            : variant === "sea"
              ? seaLessonInfo(seaLesson, lang).title
              : t("isle.tut.ui.base")}{" "}
          <small>
            {variant === "paired"
              ? t("isle.tut.ui.pairedNote")
              : variant === "sea"
                ? seaLesson === "basics"
                  ? t("isle.tut.ui.seaBasicsNote")
                  : t("isle.tut.ui.seaNote")
                : t("isle.tut.ui.baseNote")}
          </small>
        </span>
        {onLessonMenu && (
          <button className="text-button" onClick={onLessonMenu}>
            <ArrowLeft size={14} />
            {t("isle.tut.ui.otherScenario")}
          </button>
        )}
        <button className="text-button" onClick={onExit}>
          {t("isle.tut.ui.saveExit")}
          <ArrowRight size={14} />
        </button>
      </div>
      <nav className="guide-chapters" aria-label={t("isle.tut.ui.chapters")}>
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
              {t("isle.tut.ui.resume", { n: resume + 1 })}
            </button>
          )}
          {scene.mode === "welcome" ? (
            <button className="primary compact" onClick={() => enter(index + 1, true)}>
              {t("isle.tut.ui.start")}
              <ArrowRight size={16} />
            </button>
          ) : scene.mode === "finish" ? (
            <button className="primary compact" onClick={onComplete ?? onExit}>
              {completionLabel ?? t("isle.tut.ui.invite")}
              <Flag size={16} />
            </button>
          ) : done ? (
            <button
              className={`primary compact${cooldown === 0 ? " guide-emphasis" : ""}`}
              disabled={cooldown > 0}
              onClick={() => enter(index + 1, true)}
            >
              {t("isle.tut.ui.next")}
              <ArrowRight size={16} />
            </button>
          ) : busy ? (
            <span className="guide-watching">
              <i />
              {t("isle.tut.ui.watching")}
            </span>
          ) : (
            <button className="guide-locate" onClick={locate}>
              <span />
              {t("isle.tut.ui.locate")}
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
            {variant === "sea" ? t("isle.tut.ui.seaDetails") : t("isle.tut.ui.details")}{" "}
            {scene.preparation && <small>{t("isle.tut.ui.preset")}</small>}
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
            {t("isle.tut.ui.previous")}
          </button>
          <button className="text-button" onClick={() => enter(index)}>
            <RotateCcw size={13} />
            {t("isle.tut.ui.restart")}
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
          instruction: done ? t("isle.tut.ui.stepDoneTable") : task,
        }}
      />
    </section>
  );
}
