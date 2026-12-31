"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { balancedLessons } from "@/lib/world/balanced-guide";
import { resolvedMove, stepLesson, matchesLessonAction } from "@/lib/world/tutorial";
import { project, type Action } from "@/lib/world/game";
import { presentationMs } from "@/lib/world/motion";
import { WORLD_BUNDLES } from "@/lib/world/messages";
import { worldTutorial } from "@/lib/world/tutorial-text";
import { useErrorText, useLang, useT } from "@/lib/i18n/react";
import WorldTable from "./table";
export default function WorldTutorial({ onExit }: { onExit: () => void }) {
  const { lang } = useLang(),
    t = useT(worldTutorial),
    errorText = useErrorText(WORLD_BUNDLES),
    all = useMemo(() => balancedLessons(lang), [lang]),
    [index, setIndex] = useState(0),
    [g, setG] = useState(all[0].game),
    [at, setAt] = useState(0),
    [waiting, setWaiting] = useState(false),
    [resume, setResume] = useState<number | null>(null),
    lock = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    [builtFor, setBuiltFor] = useState(lang);
  // The practice players' names and the lesson text depend on the language, so a
  // switch restarts the current lesson from the lessons built for the new one.
  if (builtFor !== lang) {
    setBuiltFor(lang);
    setG(structuredClone(all[index].game));
    setAt(0);
  }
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
      toast(t("world.tutorial.chatOff"));
      return false;
    }
    if (!matchesLessonAction(expected, a)) {
      toast(t("world.tutorial.wrongAction"));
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
      toast.error(errorText(e, t("world.tutorial.checkAction")));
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
          {t("world.tutorial.heading")} <small>{t("world.tutorial.subheading")}</small>
        </span>
        <button className="text-button" onClick={onExit}>
          {t("world.tutorial.saveExit")}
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
                {t("world.tutorial.done")}
                {waiting ? t("world.tutorial.doneWaiting") : ""}
              </>
            ) : move.actor === 0 ? (
              lesson.text
            ) : (
              t("world.tutorial.watching", { name: g.players[move.actor].name })
            )}
          </p>
        </div>
        {done ? (
          <button
            className={`primary compact${!waiting ? " guide-emphasis" : ""}`}
            disabled={waiting}
            onClick={() => (index === all.length - 1 ? onExit() : enter(index + 1))}
          >
            {index === all.length - 1 ? t("world.tutorial.finish") : t("world.tutorial.next")}
            <ArrowRight size={16} />
          </button>
        ) : resume !== null && index === 0 ? (
          <button className="secondary compact" onClick={() => enter(resume)}>
            {t("world.tutorial.resume", { n: resume + 1 })}
          </button>
        ) : (
          <span className="world-guide-hint">
            {waiting || move.actor !== 0
              ? t("world.tutorial.watchTable")
              : t("world.tutorial.follow")}
          </span>
        )}
      </div>
      <details className="world-guide-details">
        <summary>
          <BookOpen size={14} />
          {t("world.tutorial.details")}
        </summary>
        <p>{lesson.tip}</p>
        <small>{t("world.tutorial.prepare", { text: lesson.prepare })}</small>
      </details>
      <div className="world-guide-nav">
        <button onClick={() => enter(Math.max(0, index - 1))} disabled={!index}>
          <ArrowLeft size={13} />
          {t("world.tutorial.prev")}
        </button>
        <button onClick={() => enter(index)}>
          <RotateCcw size={13} />
          {t("world.tutorial.retry")}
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
