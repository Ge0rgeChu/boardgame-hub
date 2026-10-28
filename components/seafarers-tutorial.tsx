"use client";

import { useEffect, useState, useRef } from "react";
import { ArrowLeft, ArrowRight, Compass, Sailboat, Check } from "lucide-react";
import type { GameView } from "@/lib/game";
import { SEA_SCENARIOS, type SeaScenario } from "@/lib/seafarers-maps";
import {
  SEA_LESSONS,
  seaLessonSaveKey,
  legacySeaLesson,
  type SeaLesson,
} from "@/lib/seafarers-tutorial";
import Tutorial from "./tutorial";

const LAST_LESSON = "isle-sea-last-lesson-v1";
const scenarios = Object.keys(SEA_SCENARIOS) as SeaScenario[];

export default function SeafarersTutorial({
  onExit,
  onCreate,
  onAudioState,
}: {
  onExit: () => void;
  onCreate: (scenario: SeaScenario) => void;
  onAudioState?: (g: GameView | null, blocked?: boolean) => void;
}) {
  const [lesson, setLesson] = useState<SeaLesson | null>(null);
  const [last, setLast] = useState<SeaLesson | null>(null);
  const [completed, setCompleted] = useState<SeaLesson[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (lesson) return;
    heading.current?.focus({ preventScroll: true });
    onAudioState?.(null);
    try {
      const saved = localStorage.getItem(LAST_LESSON);
      const valid = (id: string | null): id is SeaLesson => !!id && Object.hasOwn(SEA_LESSONS, id);
      const old = localStorage.getItem("isle-seafarers-guide-v2");
      setLast(valid(saved) ? saved : old !== null ? legacySeaLesson(Number(old)) : null);
      setCompleted(
        (["basics", ...scenarios] as SeaLesson[]).filter((id) => {
          const progress = JSON.parse(localStorage.getItem(seaLessonSaveKey(id)) ?? "null");
          return (
            Number.isInteger(progress?.step) &&
            Number.isInteger(progress?.total) &&
            progress.total > 1 &&
            progress.step === progress.total - 1
          );
        }),
      );
    } catch {}
  }, [lesson, onAudioState]);
  function choose(id: SeaLesson) {
    try {
      localStorage.setItem(LAST_LESSON, id);
    } catch {}
    setLesson(id);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  if (lesson) {
    return (
      <Tutorial
        key={lesson}
        variant="sea"
        seaLesson={lesson}
        onExit={onExit}
        onLessonMenu={() => setLesson(null)}
        onComplete={lesson === "basics" ? () => setLesson(null) : () => onCreate(lesson)}
        completionLabel={
          lesson === "basics" ? "选择一个场景" : `创建「${SEA_SCENARIOS[lesson].name}」房间`
        }
        onAudioState={onAudioState}
      />
    );
  }
  return (
    <section className="sea-lessons" aria-labelledby="sea-lessons-title">
      <button className="text-button" onClick={onExit}>
        <ArrowLeft size={15} /> 返回卡坦岛
      </button>
      <header className="sea-lessons-heading">
        <span className="eyebrow">
          <Compass size={17} /> 已会基础卡坦岛
        </span>
        <h1 id="sea-lessons-title" ref={heading} tabIndex={-1}>
          这次，想去哪里？
        </h1>
        <p>一局只玩一个场景。选你想玩的那一关，只学它多出来的规则。</p>
        {last && (
          <button className="text-button sea-last-lesson" onClick={() => choose(last)}>
            回到上次的「{SEA_LESSONS[last].title}」<ArrowRight size={15} />
          </button>
        )}
      </header>
      <aside className="sea-basics-entry">
        <Sailboat size={26} aria-hidden="true" />
        <div>
          <h2>第一次出海？先认识船</h2>
          <p>造船、移动旧船、金矿和海盗各练一次。已经会了，就直接选场景。</p>
        </div>
        <button className="secondary compact" onClick={() => choose("basics")}>
          航海入门
          <ArrowRight size={15} />
        </button>
      </aside>
      <div className="sea-lesson-grid" aria-label="九个独立场景教程">
        {scenarios.map((id, i) => (
          <article className="sea-lesson-card" key={id}>
            <div className="sea-lesson-card-heading">
              <span className="sea-lesson-number">{String(i + 1).padStart(2, "0")}</span>
              <h2>{SEA_SCENARIOS[id].name}</h2>
              {completed.includes(id) && <Check size={17} aria-label="练习完成" />}
            </div>
            <p>{SEA_LESSONS[id].summary}</p>
            <small>{SEA_LESSONS[id].winGoal}</small>
            <button
              className="text-button"
              onClick={() => choose(id)}
              aria-label={`学习${SEA_SCENARIOS[id].name}`}
            >
              {completed.includes(id) ? "再练一次" : "学习这个场景"}
              <ArrowRight size={15} />
            </button>
          </article>
        ))}
      </div>
      <p className="sea-lessons-note">
        按顺序体验会逐步遇到新玩法，也可以直接挑选。每个场景单独保存进度，学完会回到自己的开房选项。
      </p>
    </section>
  );
}
