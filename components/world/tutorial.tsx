"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { balancedLessons } from "@/lib/world/balanced-guide";
import { resolvedMove, stepLesson, matchesLessonAction } from "@/lib/world/tutorial";
import { project, type Action } from "@/lib/world/game";
import { presentationMs } from "@/lib/world/motion";
import WorldTable from "./table";
export default function WorldTutorial({ onExit }: { onExit: () => void }) {
  const all = useMemo(balancedLessons, []),
    [index, setIndex] = useState(0),
    [g, setG] = useState(all[0].game),
    [at, setAt] = useState(0),
    [waiting, setWaiting] = useState(false),
    [resume, setResume] = useState<number | null>(null),
    lock = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lesson = all[index],
    move = lesson.moves[at],
    done = !move;
  useEffect(() => {
    try {
      const n = Number(localStorage.getItem("world-balanced-tutorial-v2"));
      if (n > 0 && n < all.length) setResume(n);
    } catch {}
    return () => clearTimeout(timer.current);
  }, [all.length]);
  function enter(i: number) {
    document.querySelector(".world-guide-coach")?.scrollIntoView({ block: "start" });
    clearTimeout(timer.current);
    lock.current = false;
    setIndex(i);
    setG(structuredClone(all[i].game));
    setAt(0);
    setWaiting(false);
    try {
      localStorage.setItem("world-balanced-tutorial-v2", String(i));
    } catch {}
  }
  function act(a: Action) {
    if (lock.current || !move) return false;
    const expected = resolvedMove(g, move);
    if (a.type === "chat") {
      toast("教学棋桌中，两位朋友会自动演示。");
      return false;
    }
    if (!matchesLessonAction(expected, a)) {
      toast("本步请先完成红圈提示的操作；其他选项在正式游戏里同样可用。");
      return false;
    }
    try {
      const next = stepLesson(g, move, a);
      lock.current = true;
      setWaiting(true);
      setG(next);
      setAt((v) => v + 1);
      const delay = presentationMs(
        next.events.filter((e) => e.id > g.eventSeq),
        matchMedia("(prefers-reduced-motion: reduce)").matches,
      );
      timer.current = setTimeout(() => {
        lock.current = false;
        setWaiting(false);
      }, delay);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "请检查操作。");
      return false;
    }
  }
  useEffect(() => {
    if (waiting || !move || move.actor === 0) return;
    const t = setTimeout(() => act(resolvedMove(g, move)), 750);
    return () => clearTimeout(t);
  }, [at, waiting, index]);
  return (
    <section className="world-tutorial">
      <div className="guide-topline">
        <span>
          新手教学 <small>两位模拟玩家 · 实战棋桌</small>
        </span>
        <button className="text-button" onClick={onExit}>
          保存并退出
        </button>
      </div>
      <div className="world-guide-chapters">
        {Array.from(new Set(all.map((l) => l.chapter))).map((c) => (
          <button
            key={c}
            className={lesson.chapter === c ? "active" : ""}
            onClick={() => enter(all.findIndex((l) => l.chapter === c))}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="world-guide-coach">
        <span className="world-guide-number">
          {String(index + 1).padStart(2, "0")}
          <small>/ {all.length}</small>
        </span>
        <div>
          <h1>{lesson.title}</h1>
          <p>
            {done ? (
              <>
                <Check size={15} />
                这一步完成了。{waiting ? " 等棋桌动画结束后继续。" : ""}
              </>
            ) : move.actor === 0 ? (
              lesson.text
            ) : (
              `观察${g.players[move.actor].name}的行动…`
            )}
          </p>
        </div>
        {done ? (
          <button
            className={`primary compact${!waiting ? " guide-emphasis" : ""}`}
            disabled={waiting}
            onClick={() => (index === all.length - 1 ? onExit() : enter(index + 1))}
          >
            {index === all.length - 1 ? "去和朋友开局" : "下一步"}
            <ArrowRight size={16} />
          </button>
        ) : resume !== null && index === 0 ? (
          <button className="secondary compact" onClick={() => enter(resume)}>
            继续第 {resume + 1} 步
          </button>
        ) : (
          <span className="world-guide-hint">
            {waiting || move.actor !== 0 ? "观察棋桌变化…" : "跟着红圈操作 ↓"}
          </span>
        )}
      </div>
      <details className="world-guide-details">
        <summary>
          <BookOpen size={14} />
          本步规则与教学预设
        </summary>
        <p>{lesson.tip}</p>
        <small>教学预设：{lesson.prepare}</small>
      </details>
      <div className="world-guide-nav">
        <button onClick={() => enter(Math.max(0, index - 1))} disabled={!index}>
          <ArrowLeft size={13} />
          上一步
        </button>
        <button onClick={() => enter(index)}>
          <RotateCcw size={13} />
          重练本步
        </button>
      </div>
      <WorldTable
        key={index}
        g={project(g, g.players[0].id)}
        send={act}
        busy={waiting || (!!move && move.actor !== 0)}
        guide={{ action: !done && move.actor === 0 ? resolvedMove(g, move) : null, waiting }}
      />
    </section>
  );
}
