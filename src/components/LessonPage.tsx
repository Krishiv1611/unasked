"use client";

import { useState } from "react";
import { jacket, type Lesson } from "@/lib/lesson";

type Shown = Pick<Lesson, "problem" | "steps"> & { lastLine: Lesson["lastLine"] | null; code?: boolean };

/**
 * The jacket problem as an exercise-book page. The last line stays hidden until asked for.
 * On a phone, only the lit step shows at first, so the choices below stay in view.
 */
export function LessonPage({ lit, compact = false, lesson = jacket }: { lit: number | null; compact?: boolean; lesson?: Shown }) {
  const [showLast, setShowLast] = useState(false);
  const [showAll, setShowAll] = useState(lit === null);
  return (
    <section className={compact ? "page page-compact" : "page"} data-folded={!showAll || undefined} aria-label="The problem and its worked steps">
      <p className="problem">{lesson.problem}</p>
      <ol className={lesson.code ? "steps code" : "steps"}>
        {lesson.steps.map((s) => (
          <li key={s.n} className={s.n === lit ? "step lit" : "step"} aria-current={s.n === lit ? "step" : undefined}>
            <span className="step-n">{s.n}</span>
            <span className="step-text">{s.text}</span>
          </li>
        ))}
        {showLast && lesson.lastLine && (
          <li className="step">
            <span className="step-n">{lesson.lastLine.n}</span>
            <span className="step-text">{lesson.lastLine.text}</span>
          </li>
        )}
      </ol>
      {!showAll && (
        <button type="button" className="quiet unfold" onClick={() => setShowAll(true)}>{lesson.code ? "Show all the code" : "Show all the steps"}</button>
      )}
      {lesson.lastLine && <button type="button" className="quiet last-line" aria-expanded={showLast} onClick={() => setShowLast((v) => !v)}>
        {showLast ? "Hide the last line" : "Show the last line"}
      </button>}
    </section>
  );
}
