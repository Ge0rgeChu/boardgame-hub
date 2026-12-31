"use client";

import { useEffect, useState, useRef } from "react";
import { ArrowLeft, ArrowRight, Compass, Sailboat, Check } from "lucide-react";
import type { GameView } from "@/lib/isle/game";
import { SEA_SCENARIOS, type SeaScenario } from "@/lib/isle/seafarers-maps";
import {
  SEA_LESSONS,
  seaLessonInfo,
  seaLessonSaveKey,
  legacySeaLesson,
  type SeaLesson,
} from "@/lib/isle/seafarers-tutorial";
import { useLang, useT } from "@/lib/i18n/react";
import { isle } from "@/lib/isle/messages";
import { isleTutorial } from "@/lib/isle/tutorial";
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
  const { lang } = useLang(),
    t = useT(isleTutorial),
    tIsle = useT(isle);
  const scenarioName = (id: SeaScenario) => tIsle(`isle.scenario.${id}`);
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
          lesson === "basics"
            ? t("isle.tut.menu.chooseScenario")
            : t("isle.tut.menu.createRoom", { name: scenarioName(lesson) })
        }
        onAudioState={onAudioState}
      />
    );
  }
  return (
    <section className="sea-lessons" aria-labelledby="sea-lessons-title">
      <button className="text-button" onClick={onExit}>
        <ArrowLeft size={15} /> {t("isle.tut.menu.back")}
      </button>
      <header className="sea-lessons-heading">
        <span className="eyebrow">
          <Compass size={17} /> {t("isle.tut.menu.eyebrow")}
        </span>
        <h1 id="sea-lessons-title" ref={heading} tabIndex={-1}>
          {t("isle.tut.menu.title")}
        </h1>
        <p>{t("isle.tut.menu.lead")}</p>
        {last && (
          <button className="text-button sea-last-lesson" onClick={() => choose(last)}>
            {t("isle.tut.menu.last", { title: seaLessonInfo(last, lang).title })}
            <ArrowRight size={15} />
          </button>
        )}
      </header>
      <aside className="sea-basics-entry">
        <Sailboat size={26} aria-hidden="true" />
        <div>
          <h2>{t("isle.tut.menu.basicsTitle")}</h2>
          <p>{t("isle.tut.menu.basicsBody")}</p>
        </div>
        <button className="secondary compact" onClick={() => choose("basics")}>
          {t("isle.tut.menu.basicsButton")}
          <ArrowRight size={15} />
        </button>
      </aside>
      <div className="sea-lesson-grid" aria-label={t("isle.tut.menu.grid")}>
        {scenarios.map((id, i) => (
          <article className="sea-lesson-card" key={id}>
            <div className="sea-lesson-card-heading">
              <span className="sea-lesson-number">{String(i + 1).padStart(2, "0")}</span>
              <h2>{scenarioName(id)}</h2>
              {completed.includes(id) && (
                <Check size={17} aria-label={t("isle.tut.menu.completed")} />
              )}
            </div>
            <p>{seaLessonInfo(id, lang).summary}</p>
            <small>{seaLessonInfo(id, lang).winGoal}</small>
            <button
              className="text-button"
              onClick={() => choose(id)}
              aria-label={t("isle.tut.menu.learnAria", { name: scenarioName(id) })}
            >
              {completed.includes(id) ? t("isle.tut.menu.again") : t("isle.tut.menu.learn")}
              <ArrowRight size={15} />
            </button>
          </article>
        ))}
      </div>
      <p className="sea-lessons-note">{t("isle.tut.menu.note")}</p>
    </section>
  );
}
